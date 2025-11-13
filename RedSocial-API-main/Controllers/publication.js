const Publication = require("../models/publication");
const User = require("../models/user");

const pruebaPublication = (req, res) => {
    return res.status(200).send({
        message: "Mensaje enviado desde controller/publication.js"
    });
}

// Obtener todas las publicaciones
const getPublications = async (req, res) => {
    try {
        const userId = req.user.id; // Usuario autenticado
        
        const publications = await Publication.find()
            .populate('user_id', 'name surname nick image')
            .populate('comments.user_id', 'name surname nick image')
            .sort({ created_at: -1 })
            .exec();

        // Agregar contadores y verificar si el usuario dio like
        const publicationsWithStats = publications.map(pub => {
            const pubObj = pub.toObject();
            return {
                ...pubObj,
                likesCount: pub.likes ? pub.likes.length : 0,
                commentsCount: pub.comments ? pub.comments.length : 0,
                isLiked: pub.likes ? pub.likes.some(like => like.toString() === userId) : false,
                isSaved: false // Puedes implementar guardados después
            };
        });

        return res.status(200).send({
            status: "success",
            publications: publicationsWithStats
        });

    } catch (error) {
        console.error("Error al obtener publicaciones:", error);
        return res.status(500).send({
            status: "error",
            message: "Error al obtener las publicaciones",
            error: error.message
        });
    }
};

// Dar/quitar like
const toggleLike = async (req, res) => {
    try {
        const publicationId = req.params.id;
        const userId = req.user.id;

        console.log("Toggle Like - PublicationID:", publicationId, "UserID:", userId);

        const publication = await Publication.findById(publicationId);

        if (!publication) {
            return res.status(404).send({
                status: "error",
                message: "Publicación no encontrada"
            });
        }

        // Verificar si ya dio like
        const likeIndex = publication.likes.findIndex(like => like.toString() === userId);

        if (likeIndex > -1) {
            // Quitar like
            publication.likes.splice(likeIndex, 1);
            console.log("Like removido");
        } else {
            // Dar like
            publication.likes.push(userId);
            console.log("Like agregado");
        }

        await publication.save();

        return res.status(200).send({
            status: "success",
            message: likeIndex > -1 ? "Like eliminado" : "Like agregado",
            isLiked: likeIndex === -1,
            likesCount: publication.likes.length
        });

    } catch (error) {
        console.error("Error en toggleLike:", error);
        return res.status(500).send({
            status: "error",
            message: "Error al procesar el like",
            error: error.message
        });
    }
};

// Agregar comentario
const addComment = async (req, res) => {
    try {
        const publicationId = req.params.id;
        const userId = req.user.id;
        const { text } = req.body;

        console.log("=== ADD COMMENT DEBUG ===");
        console.log("Publication ID:", publicationId);
        console.log("User ID:", userId);
        console.log("Text:", text);
        console.log("Body completo:", req.body);

        // Validar que el texto existe
        if (!text || text.trim() === '') {
            return res.status(400).send({
                status: "error",
                message: "El comentario no puede estar vacío"
            });
        }

        // Buscar la publicación
        const publication = await Publication.findById(publicationId);

        if (!publication) {
            return res.status(404).send({
                status: "error",
                message: "Publicación no encontrada"
            });
        }

        // Verificar que el usuario existe
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).send({
                status: "error",
                message: "Usuario no encontrado"
            });
        }

        console.log("Usuario encontrado:", user.nick);
        console.log("Comments antes:", publication.comments.length);

        // Crear el nuevo comentario
        const newComment = {
            user_id: userId,
            text: text.trim(),
            created_at: new Date()
        };

        // Agregar el comentario
        publication.comments.push(newComment);
        
        // Guardar la publicación
        const savedPublication = await publication.save();
        
        console.log("Comments después:", savedPublication.comments.length);
        console.log("Último comentario:", savedPublication.comments[savedPublication.comments.length - 1]);

        // Obtener el comentario con información del usuario poblada
        const populatedPublication = await Publication.findById(publicationId)
            .populate('comments.user_id', 'name surname nick image')
            .exec();

        const addedComment = populatedPublication.comments[populatedPublication.comments.length - 1];

        console.log("Comentario agregado y poblado:", addedComment);

        return res.status(200).send({
            status: "success",
            message: "Comentario agregado correctamente",
            comment: {
                _id: addedComment._id,
                text: addedComment.text,
                user_id: addedComment.user_id,
                created_at: addedComment.created_at,
                username: addedComment.user_id.nick,
                userAvatar: addedComment.user_id.image || 'assets/default-avatar.png'
            },
            commentsCount: populatedPublication.comments.length
        });

    } catch (error) {
        console.error("Error completo en addComment:", error);
        return res.status(500).send({
            status: "error",
            message: "Error al agregar comentario",
            error: error.message,
            stack: error.stack
        });
    }
};

// Obtener comentarios de una publicación
const getComments = async (req, res) => {
    try {
        const publicationId = req.params.id;

        console.log("Obteniendo comentarios para publicación:", publicationId);

        const publication = await Publication.findById(publicationId)
            .populate('comments.user_id', 'name surname nick image')
            .exec();

        if (!publication) {
            return res.status(404).send({
                status: "error",
                message: "Publicación no encontrada"
            });
        }

        console.log("Comentarios encontrados:", publication.comments.length);

        // Formatear comentarios
        const formattedComments = publication.comments.map(comment => ({
            _id: comment._id,
            text: comment.text,
            created_at: comment.created_at,
            username: comment.user_id.nick,
            userAvatar: comment.user_id.image || 'assets/default-avatar.png'
        }));

        return res.status(200).send({
            status: "success",
            comments: formattedComments,
            commentsCount: formattedComments.length
        });

    } catch (error) {
        console.error("Error al obtener comentarios:", error);
        return res.status(500).send({
            status: "error",
            message: "Error al obtener comentarios",
            error: error.message
        });
    }
};

// Verificar si el usuario dio like
const checkLike = async (req, res) => {
    try {
        const publicationId = req.params.id;
        const userId = req.user.id;

        const publication = await Publication.findById(publicationId);

        if (!publication) {
            return res.status(404).send({
                status: "error",
                message: "Publicación no encontrada"
            });
        }

        const isLiked = publication.likes.some(like => like.toString() === userId);

        return res.status(200).send({
            status: "success",
            isLiked: isLiked,
            likesCount: publication.likes.length
        });

    } catch (error) {
        console.error("Error al verificar like:", error);
        return res.status(500).send({
            status: "error",
            message: "Error al verificar like",
            error: error.message
        });
    }
};

module.exports = {
    pruebaPublication,
    getPublications,
    toggleLike,
    addComment,
    getComments,
    checkLike
}