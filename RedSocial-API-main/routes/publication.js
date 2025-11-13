const express = require("express");
const router = express.Router();
const PublicationController = require("../controllers/publication");
const auth = require("../middlewares/auth");

// Definir rutas
router.get("/prueba-publication", PublicationController.pruebaPublication);
router.get("/publications", auth.auth, PublicationController.getPublications);
router.post("/like/:id", auth.auth, PublicationController.toggleLike);
router.post("/comment/:id", auth.auth, PublicationController.addComment);
router.get("/comments/:id", auth.auth, PublicationController.getComments);
router.get("/check-like/:id", auth.auth, PublicationController.checkLike);

// Exportar router
module.exports = router;