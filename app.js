const express = require('express');
const cors = require('cors');
const sql = require('mssql');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Configuración de la Base de Datos (Lee del archivo .env)
const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: {
        encrypt: true, // Obligatorio para Azure
        trustServerCertificate: false
    }
};

// Conexión a la Base de Datos
sql.connect(dbConfig).then(pool => {
    if (pool.connected) {
        console.log('✅ Conectado exitosamente a Azure SQL Database');
    }
}).catch(err => {
    console.error('❌ Error al conectar a la base de datos:', err);
});

// --- RUTAS DE LA API ---

// 1. Obtener todos los productos (GET)
app.get('/api/products', async (req, res) => {
    try {
        // Hacemos la consulta SQL directa
        const result = await sql.query`SELECT * FROM Products`;
        res.json(result.recordset);
    } catch (err) {
        // Si la tabla no existe aún (es normal al principio), devolvemos error controlado
        console.error(err);
        res.status(500).send(err.message);
    }
});

// 2. Inicializar la Base de Datos (POST) - ¡EJECUTAR ESTO PRIMERO!
// Este endpoint crea la tabla 'Products' si no existe y agrega datos de prueba.
app.post('/api/products/init', async (req, res) => {
    try {
        // Script SQL para crear la tabla si no existe
        await sql.query`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Products' and xtype='U')
            CREATE TABLE Products (
                id INT PRIMARY KEY IDENTITY(1,1),
                name NVARCHAR(50),
                price DECIMAL(10, 2)
            );
            
            -- Insertamos datos solo si la tabla está vacía (opcional)
            IF NOT EXISTS (SELECT * FROM Products)
            BEGIN
                INSERT INTO Products (name, price) VALUES ('Notebook Gamer', 950000);
                INSERT INTO Products (name, price) VALUES ('Mouse RGB', 15000);
                INSERT INTO Products (name, price) VALUES ('Teclado Mecánico', 45000);
            END
        `;
        res.send("✅ Tabla 'Products' verificada/creada y datos listos.");
    } catch (err) {
        console.error(err);
        res.status(500).send(err.message);
    }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});