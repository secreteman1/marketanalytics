BEGIN;

LOCK TABLE orders, customers IN ACCESS EXCLUSIVE MODE;

ALTER TABLE customers
    ADD COLUMN IF NOT EXISTS order_count INTEGER NOT NULL DEFAULT 0 CHECK (order_count >= 0),
    ADD COLUMN IF NOT EXISTS total_spent NUMERIC NOT NULL DEFAULT 0 CHECK (total_spent >= 0);

UPDATE customers c
SET (order_count, total_spent) = (
    SELECT COUNT(*)::INTEGER, COALESCE(SUM(total_amount * quantity), 0)
    FROM orders WHERE customer_id = c.customer_id
);

ALTER TABLE customers
    DROP COLUMN IF EXISTS discount_percent,
    DROP COLUMN IF EXISTS loyalty_points;

CREATE INDEX IF NOT EXISTS orders_customer_id_idx ON orders(customer_id);
DROP TRIGGER IF EXISTS orders_customer_totals ON orders;

CREATE OR REPLACE FUNCTION update_customer_totals()
RETURNS TRIGGER AS $$
DECLARE
    customer_ids INTEGER[];
BEGIN
    IF TG_OP = 'INSERT' THEN
        customer_ids := ARRAY[NEW.customer_id];
    ELSIF TG_OP = 'DELETE' THEN
        customer_ids := ARRAY[OLD.customer_id];
    ELSE
        customer_ids := ARRAY[OLD.customer_id, NEW.customer_id];
    END IF;

    -- Сериализуем пересчёт; порядок блокировок одинаков при переносе заказа.
    PERFORM customer_id FROM customers
    WHERE customer_id = ANY(customer_ids)
    ORDER BY customer_id FOR NO KEY UPDATE;

    UPDATE customers c
    SET (order_count, total_spent) = (
        SELECT COUNT(*)::INTEGER, COALESCE(SUM(total_amount * quantity), 0)
        FROM orders WHERE customer_id = c.customer_id
    )
    WHERE c.customer_id = ANY(customer_ids);
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_customer_totals
AFTER INSERT OR UPDATE OR DELETE ON orders
FOR EACH ROW EXECUTE FUNCTION update_customer_totals();

COMMIT;
