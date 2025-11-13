const express = require("express");
const router = express.Router();
const FollowController = require("../Controllers/follow");
const auth = require("../middlewares/auth");

// Definir rutas
router.get("/prueba-follow", FollowController.pruebaFollows);
router.post("/getFollowsByFollowerId", auth.auth, FollowController.getFollowsByFollowerId);
router.get("/followers/:id?", auth.auth, FollowController.getFollowersByUserId);
router.post("/follow", auth.auth, FollowController.follow);
router.delete("/unfollow/:id", auth.auth, FollowController.unfollow);

module.exports = router;

// Obtener seguidores de un usuario
router.post("/getFollowersByUserId", auth.auth, async (req, res) => {
    try {
        const { id_seguido } = req.body;
        
        const Follow = require("../models/follow");
        const followers = await Follow.find({ id_seguido: id_seguido })
            .populate('id_seguidor', 'name nick image')
            .exec();

        return res.status(200).send({
            status: "success",
            message: followers.length > 0 ? "Seguidores obtenidos" : "No tienes seguidores",
            followers: followers
        });

    } catch (error) {
        console.error("Error al obtener followers:", error);
        return res.status(500).send({
            status: "error",
            message: "Error al obtener seguidores",
            error: error.message
        });
    }
});