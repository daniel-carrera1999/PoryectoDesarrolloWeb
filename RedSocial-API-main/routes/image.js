const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Configuración de multer para subir imágenes de publicaciones
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "./uploads/publications/");
    },
    filename: (req, file, cb) => {
        cb(null, "publication-" + Date.now() + "-" + file.originalname);
    }
});

const uploads = multer({ storage });

// Subir imagen de publicación
router.post("/upload", [auth.auth, uploads.single("file0")], async (req, res) => {
    try {
        // Verificar que se subió un archivo
        if (!req.file) {
            return res.status(404).send({
                status: "error",
                message: "Petición no incluye imagen"
            });
        }

        // Obtener el nombre del archivo
        let image = req.file.originalname;

        // Sacar la extensión del archivo
        const imageSplit = image.split(".");
        const extension = imageSplit[imageSplit.length - 1].toLowerCase();

        // Comprobar extensión
        const validExtensions = ["png", "jpg", "jpeg", "gif", "webp"];
        if (!validExtensions.includes(extension)) {
            // Borrar archivo subido
            const filePath = req.file.path;
            fs.unlinkSync(filePath);

            return res.status(400).send({
                status: "error",
                message: "Extensión del fichero inválida"
            });
        }

        // ✅ GUARDAR EN LA BASE DE DATOS
        const Publication = require("../models/publication");
        const newPublication = new Publication({
            user_id: req.user.id,
            text: req.body.description || req.body.text || "Sin descripción",
            image: req.file.filename,
            created_at: Date.now()
        });
        
        const publicationStored = await newPublication.save();
        console.log("💾 Publicación guardada en BD:", publicationStored._id);

        return res.status(200).send({
            status: "success",
            message: "Imagen subida correctamente",
            file: req.file.filename,
            publication: publicationStored
        });

    } catch (error) {
        console.error("❌ Error:", error);
        return res.status(500).send({
            status: "error",
            message: "Error al subir la imagen",
            error: error.message
        });
    }
});

// Obtener todas las publicaciones
router.get("/publications", auth.auth, async (req, res) => {
    try {
        // ✅ OBTENER DE LA BASE DE DATOS
        const Publication = require("../models/publication");
        const publications = await Publication.find()
            .populate('user_id', 'name surname nick image')
            .sort({ created_at: -1 })
            .exec();

        return res.status(200).send({
            status: "success",
            message: "Publicaciones obtenidas correctamente",
            publications: publications
        });

    } catch (error) {
        console.error("❌ Error:", error);
        return res.status(500).send({
            status: "error",
            message: "Error al obtener publicaciones",
            error: error.message
        });
    }
});

// Obtener publicaciones de un usuario específico
router.get("/publications/user/:userId", auth.auth, async (req, res) => {
    try {
        const userId = req.params.userId;
        
        // ✅ OBTENER DE LA BASE DE DATOS
        const Publication = require("../models/publication");
        const publications = await Publication.find({ user_id: userId })
            .populate('user_id', 'name surname nick image')
            .sort({ created_at: -1 })
            .exec();

        return res.status(200).send({
            status: "success",
            message: publications.length > 0 ? "Publicaciones obtenidas correctamente" : "No hay publicaciones aún",
            publications: publications
        });

    } catch (error) {
        console.error("❌ Error:", error);
        return res.status(500).send({
            status: "error",
            message: "Error al obtener publicaciones",
            error: error.message
        });
    }
});

// Servir imagen de publicación específica
router.get("/publications/:file", (req, res) => {
    const file = req.params.file;
    const filePath = path.join(__dirname, "../uploads/publications/", file);

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            return res.status(404).send({
                status: "error",
                message: "No existe la imagen"
            });
        }
        return res.sendFile(filePath);
    });
});

module.exports = router;