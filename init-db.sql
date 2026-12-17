\encoding UTF8
\set ON_ERROR_STOP on

CREATE DATABASE shop_db;
\connect shop_db

BEGIN;

CREATE TABLE customers (
    customer_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    registration_date DATE NOT NULL,
    order_count INTEGER NOT NULL DEFAULT 0 CHECK (order_count >= 0),
    total_spent NUMERIC NOT NULL DEFAULT 0 CHECK (total_spent >= 0)
);

CREATE TABLE orders (
    order_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    product_name VARCHAR(150) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    order_date DATE NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id)
        REFERENCES customers(customer_id)
);

CREATE INDEX orders_customer_id_idx ON orders(customer_id);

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

INSERT INTO customers (full_name, registration_date)
VALUES
    ('Анна Иванова', '2026-01-10'),
    ('Иван Петров', '2026-02-15'),
    ('Мария Сидорова', '2026-03-20');

INSERT INTO orders (customer_id, product_name, total_amount, order_date, quantity)
VALUES
    (1, 'Клавиатура', 3500.00, '2026-04-01', 1),
    (1, 'Мышь', 2400.00, '2026-04-02', 2),
    (2, 'Монитор', 18000.00, '2026-04-03', 1),
    (3, 'USB-кабель', 900.00, '2026-04-04', 3);

COMMIT;
