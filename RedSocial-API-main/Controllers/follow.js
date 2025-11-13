const Follow = require("../models/follow");

const pruebaFollows = (req, res) => {
    return res.status(200).send({
        message: "Mensaje enviado desde controllers/follow.js"
    });
};

// Obtener los usuarios que sigue un usuario (following)
const getFollowsByFollowerId = async (req, res) => {
    try {
        const userId = req.body.userId || req.user.id;

        // Buscar todos los follows donde el follower_id es el usuario actual
        const follows = await Follow.find({ follower_id: userId })
            .populate('followed_id', 'name surname nick email image')
            .exec();

        if (!follows || follows.length === 0) {
            return res.status(200).send({
                status: "success",
                message: "No sigues a ningún usuario",
                follows: []
            });
        }

        return res.status(200).send({
            status: "success",
            follows: follows
        });

    } catch (error) {
        return res.status(500).send({
            status: "error",
            message: "Error al obtener los follows",
            error: error.message
        });
    }
};

// Obtener los seguidores de un usuario (followers)
const getFollowersByUserId = async (req, res) => {
    try {
        const userId = req.params.id || req.user.id;

        const followers = await Follow.find({ followed_id: userId })
            .populate('follower_id', 'name surname nick email image')
            .exec();

        if (!followers || followers.length === 0) {
            return res.status(200).send({
                status: "success",
                message: "No tienes seguidores",
                followers: []
            });
        }

        return res.status(200).send({
            status: "success",
            followers: followers
        });

    } catch (error) {
        return res.status(500).send({
            status: "error",
            message: "Error al obtener los seguidores",
            error: error.message
        });
    }
};

// Seguir a un usuario
const follow = async (req, res) => {
    try {
        const followerId = req.user.id; // El que sigue
        const followedId = req.body.followed_id; // El que es seguido

        if (!followedId) {
            return res.status(400).send({
                status: "error",
                message: "Falta el ID del usuario a seguir"
            });
        }

        // Verificar que no se siga a sí mismo
        if (followerId === followedId) {
            return res.status(400).send({
                status: "error",
                message: "No puedes seguirte a ti mismo"
            });
        }

        // Verificar si ya lo sigue
        const existingFollow = await Follow.findOne({
            follower_id: followerId,
            followed_id: followedId
        });

        if (existingFollow) {
            return res.status(400).send({
                status: "error",
                message: "Ya sigues a este usuario"
            });
        }

        // Crear el follow
        const newFollow = new Follow({
            follower_id: followerId,
            followed_id: followedId
        });

        await newFollow.save();

        return res.status(200).send({
            status: "success",
            message: "Usuario seguido correctamente",
            follow: newFollow
        });

    } catch (error) {
        return res.status(500).send({
            status: "error",
            message: "Error al seguir al usuario",
            error: error.message
        });
    }
};

// Dejar de seguir a un usuario
const unfollow = async (req, res) => {
    try {
        const followerId = req.user.id;
        const followedId = req.params.id;

        const followDeleted = await Follow.findOneAndDelete({
            follower_id: followerId,
            followed_id: followedId
        });

        if (!followDeleted) {
            return res.status(404).send({
                status: "error",
                message: "No sigues a este usuario"
            });
        }

        return res.status(200).send({
            status: "success",
            message: "Has dejado de seguir a este usuario"
        });

    } catch (error) {
        return res.status(500).send({
            status: "error",
            message: "Error al dejar de seguir",
            error: error.message
        });
    }
};

module.exports = {
    pruebaFollows,
    getFollowsByFollowerId,
    getFollowersByUserId,
    follow,
    unfollow
};