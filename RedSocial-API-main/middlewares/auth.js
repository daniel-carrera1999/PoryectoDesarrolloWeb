const jwt = require("jwt-simple");
const moment = require("moment");

const libjwt = require("../services/jwt");
const claveSecreta = libjwt.claveSecreta;

// Lista negra de tokens
const revokedTokens = [];

exports.auth = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(403).send({
            status: "error",
            message: "La petición no tiene la cabecera de autenticación"
        });
    }

    // Separar "Bearer" del token
    const token = authHeader.split(' ')[1]; // authHeader = "Bearer <token>"
    if (!token) {
        return res.status(403).send({
            status: "error",
            message: "Token no proporcionado"
        });
    }

    // Verificar si el token está revocado
    if (revokedTokens.includes(token)) {
        return res.status(401).send({
            status: "error",
            message: "Token revocado, inicie sesión de nuevo"
        });
    }

    try {
        const payload = jwt.decode(token, claveSecreta);

        if (payload.exp <= moment().unix()) {
            return res.status(401).send({
                status: "error",
                message: "Token expirado"
            });
        }

        // Guardar datos de usuario en la request
        req.user = payload;

    } catch (error) {
        return res.status(401).send({
            status: "error",
            message: "Token inválido",
            error: error.message
        });
    }

    next();
}

// Exportar la lista negra
exports.revokedTokens = revokedTokens;
