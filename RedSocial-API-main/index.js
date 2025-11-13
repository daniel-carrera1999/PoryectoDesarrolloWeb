//Importar dependencias
const {connection} = require("./database/connection.js");
const express = require("express");
const cors = require("cors");
const ImageRoutes = require("./routes/image.js");  // ← NUEVO


//Inicializar la APP
console.log("APP de Red Social arrancada");

//Conectar a la BD
connection();

//Crear servidor NODE
const app = express();
const puerto = 4000;

//Configurar cors (ANTES de los parsers)
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

//Convertir los datos de body a objetos js
app.use(express.json());
app.use(express.urlencoded({extended:true}));

//Cargar conf rutas
const UserRoutes = require("./routes/user.js");
const PublicationRoutes = require("./routes/publication.js");
const FollowRoutes = require("./routes/follow.js");

// Configurar rutas CORRECTAMENTE
app.use("/api/user", UserRoutes);
app.use("/api/publication", PublicationRoutes);  // Cambié esto también
app.use("/api/follows", FollowRoutes);  // ✅ CORRECTO
app.use("/api/images", ImageRoutes);



// Servir archivos estáticos
app.use('/uploads/avatars', express.static('uploads/avatars'));
app.use('/uploads/publications', express.static('uploads/publications'));

//Ruta de prueba
app.get("/ruta-prueba", (req, res) => {
    return res.status(200).json({
        "id": 1,
        "nombre": "Carlos Arias",
        "web": "www.chanosbusiness.com.gt"
    });
});

//Poner servidor a escuchar peticiones Http
app.listen(puerto, () => {
    console.log("Servidor de node corriendo en el puerto: ", puerto);
});