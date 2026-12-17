const router = require("express").Router();
const controller = require("../controllers/customerController");

router.get("/", controller.list);
router.get("/options", controller.options);
router.get("/:id", controller.getById);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
