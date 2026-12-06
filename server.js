
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const conexion = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
// CONFIGURACIÓN
// ==========================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// PÁGINA PRINCIPAL
// ==========================================

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ==========================================
// PRUEBA DE CONEXIÓN
// ==========================================

app.get('/api/prueba', (req, res) => {
    res.json({
        mensaje: 'API del Sistema Aeroportuario funcionando correctamente'
    });
});

// ==========================================

 // ==========================================
// AEROPUERTOS
// ==========================================

// CONSULTAR TODOS LOS AEROPUERTOS
app.get('/api/aeropuertos', (req, res) => {
    const sql = `
        SELECT id_aeropuerto, nombre, ciudad, pais, codigo_iata
        FROM aeropuertos
        ORDER BY id_aeropuerto ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar aeropuertos',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UN AEROPUERTO
app.get('/api/aeropuertos/:id', (req, res) => {
    const { id } = req.params;

    conexion.query(
        'SELECT * FROM aeropuertos WHERE id_aeropuerto = ?',
        [id],
        (error, resultados) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al consultar aeropuerto',
                    error: error.message
                });
            }

            if (resultados.length === 0) {
                return res.status(404).json({
                    mensaje: 'Aeropuerto no encontrado'
                });
            }

            res.json(resultados[0]);
        }
    );
});

// REGISTRAR AEROPUERTO
app.post('/api/aeropuertos', (req, res) => {
    const { nombre, ciudad, pais, codigo_iata } = req.body;

    if (
        !nombre || !ciudad || !pais || !codigo_iata ||
        !String(nombre).trim() ||
        !String(ciudad).trim() ||
        !String(pais).trim() ||
        !/^[A-Za-z]{3}$/.test(String(codigo_iata).trim())
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos y utiliza un código IATA de 3 letras'
        });
    }

    if (
        nombre.trim().length > 120 ||
        ciudad.trim().length > 80 ||
        pais.trim().length > 60
    ) {
        return res.status(400).json({
            mensaje: 'Uno o más campos exceden la longitud permitida'
        });
    }

    const sql = `
        INSERT INTO aeropuertos (nombre, ciudad, pais, codigo_iata)
        VALUES (?, ?, ?, ?)
    `;

    conexion.query(
        sql,
        [
            nombre.trim(),
            ciudad.trim(),
            pais.trim(),
            codigo_iata.trim().toUpperCase()
        ],
        (error, resultado) => {
            if (error) {
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        mensaje: 'El código IATA ya está registrado'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al registrar aeropuerto',
                    error: error.message
                });
            }

            res.status(201).json({
                mensaje: 'Aeropuerto registrado correctamente',
                id_aeropuerto: resultado.insertId
            });
        }
    );
});

// ACTUALIZAR AEROPUERTO
app.put('/api/aeropuertos/:id', (req, res) => {
    const { id } = req.params;
    const { nombre, ciudad, pais, codigo_iata } = req.body;

    if (
        !nombre || !ciudad || !pais || !codigo_iata ||
        !String(nombre).trim() ||
        !String(ciudad).trim() ||
        !String(pais).trim() ||
        !/^[A-Za-z]{3}$/.test(String(codigo_iata).trim())
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos y utiliza un código IATA de 3 letras'
        });
    }

    if (
        nombre.trim().length > 120 ||
        ciudad.trim().length > 80 ||
        pais.trim().length > 60
    ) {
        return res.status(400).json({
            mensaje: 'Uno o más campos exceden la longitud permitida'
        });
    }

    const sql = `
        UPDATE aeropuertos
        SET nombre = ?, ciudad = ?, pais = ?, codigo_iata = ?
        WHERE id_aeropuerto = ?
    `;

    conexion.query(
        sql,
        [
            nombre.trim(),
            ciudad.trim(),
            pais.trim(),
            codigo_iata.trim().toUpperCase(),
            id
        ],
        (error, resultado) => {
            if (error) {
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        mensaje: 'El código IATA ya está registrado'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al actualizar aeropuerto',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Aeropuerto no encontrado'
                });
            }

            res.json({
                mensaje: 'Aeropuerto actualizado correctamente'
            });
        }
    );
});

// ELIMINAR AEROPUERTO
app.delete('/api/aeropuertos/:id', (req, res) => {
    const { id } = req.params;

    conexion.query(
        'DELETE FROM aeropuertos WHERE id_aeropuerto = ?',
        [id],
        (error, resultado) => {
            if (error) {
                if (
                    error.code === 'ER_ROW_IS_REFERENCED_2' ||
                    error.code === 'ER_ROW_IS_REFERENCED'
                ) {
                    return res.status(409).json({
                        mensaje: 'No se puede eliminar este aeropuerto porque tiene registros relacionados'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al eliminar aeropuerto',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Aeropuerto no encontrado'
                });
            }

            res.json({
                mensaje: 'Aeropuerto eliminado correctamente'
            });
        }
    );
});

// ==========================================

// ==========================================
// TERMINALES - CRUD COMPLETO
// ==========================================

// CONSULTAR TODAS LAS TERMINALES
app.get('/api/terminales', (req, res) => {
    const sql = `
        SELECT
            t.id_terminal,
            t.id_aeropuerto,
            a.nombre AS aeropuerto,
            t.nombre
        FROM terminales t
        INNER JOIN aeropuertos a
            ON t.id_aeropuerto = a.id_aeropuerto
        ORDER BY t.id_terminal ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar terminales',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UNA TERMINAL POR ID
app.get('/api/terminales/:id', (req, res) => {
    const { id } = req.params;

    const sql = `
        SELECT
            t.id_terminal,
            t.id_aeropuerto,
            a.nombre AS aeropuerto,
            t.nombre
        FROM terminales t
        INNER JOIN aeropuertos a
            ON t.id_aeropuerto = a.id_aeropuerto
        WHERE t.id_terminal = ?
    `;

    conexion.query(sql, [id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar la terminal',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Terminal no encontrada'
            });
        }

        res.json(resultados[0]);
    });
});

// AGREGAR TERMINAL
app.post('/api/terminales', (req, res) => {
    const { id_aeropuerto, nombre } = req.body;

    if (!id_aeropuerto || !nombre || !nombre.trim()) {
        return res.status(400).json({
            mensaje: 'El aeropuerto y el nombre son obligatorios'
        });
    }

    const sql = `
        INSERT INTO terminales (id_aeropuerto, nombre)
        VALUES (?, ?)
    `;

    conexion.query(
        sql,
        [id_aeropuerto, nombre.trim()],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al registrar la terminal',
                    error: error.message
                });
            }

            res.status(201).json({
                mensaje: 'Terminal agregada correctamente',
                id_terminal: resultado.insertId
            });
        }
    );
});

// EDITAR TERMINAL
app.put('/api/terminales/:id', (req, res) => {
    const { id } = req.params;
    const { id_aeropuerto, nombre } = req.body;

    if (!id_aeropuerto || !nombre || !nombre.trim()) {
        return res.status(400).json({
            mensaje: 'El aeropuerto y el nombre son obligatorios'
        });
    }

    const sql = `
        UPDATE terminales
        SET id_aeropuerto = ?, nombre = ?
        WHERE id_terminal = ?
    `;

    conexion.query(
        sql,
        [id_aeropuerto, nombre.trim(), id],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al actualizar la terminal',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Terminal no encontrada'
                });
            }

            res.json({
                mensaje: 'Terminal actualizada correctamente'
            });
        }
    );
});

// ELIMINAR TERMINAL
app.delete('/api/terminales/:id', (req, res) => {
    const { id } = req.params;

    const sql = `
        DELETE FROM terminales
        WHERE id_terminal = ?
    `;

    conexion.query(sql, [id], (error, resultado) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al eliminar la terminal. Puede estar relacionada con otras tablas.',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: 'Terminal no encontrada'
            });
        }

        res.json({
            mensaje: 'Terminal eliminada correctamente'
        });
    });
});

// ==========================================

// ==========================================
// PUERTAS - CRUD COMPLETO
// ==========================================

// CONSULTAR TODAS LAS PUERTAS
app.get('/api/puertas', (req, res) => {
    const sql = `
        SELECT
            p.id_puerta,
            p.id_terminal,
            t.nombre AS terminal,
            p.codigo,
            p.estado
        FROM puertas p
        INNER JOIN terminales t
            ON p.id_terminal = t.id_terminal
        ORDER BY p.id_puerta ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar puertas',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UNA PUERTA POR ID
app.get('/api/puertas/:id', (req, res) => {
    const { id } = req.params;

    const sql = `
        SELECT
            p.id_puerta,
            p.id_terminal,
            t.nombre AS terminal,
            p.codigo,
            p.estado
        FROM puertas p
        INNER JOIN terminales t
            ON p.id_terminal = t.id_terminal
        WHERE p.id_puerta = ?
    `;

    conexion.query(sql, [id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar la puerta',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Puerta no encontrada'
            });
        }

        res.json(resultados[0]);
    });
});

// AGREGAR PUERTA
app.post('/api/puertas', (req, res) => {
    const { id_terminal, codigo, estado } = req.body;

    if (
        !id_terminal ||
        !codigo ||
        !codigo.trim() ||
        !estado ||
        !estado.trim()
    ) {
        return res.status(400).json({
            mensaje: 'La terminal, el código y el estado son obligatorios'
        });
    }

    const sql = `
        INSERT INTO puertas (id_terminal, codigo, estado)
        VALUES (?, ?, ?)
    `;

    conexion.query(
        sql,
        [id_terminal, codigo.trim(), estado.trim()],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al registrar la puerta',
                    error: error.message
                });
            }

            res.status(201).json({
                mensaje: 'Puerta agregada correctamente',
                id_puerta: resultado.insertId
            });
        }
    );
});

// EDITAR PUERTA
app.put('/api/puertas/:id', (req, res) => {
    const { id } = req.params;
    const { id_terminal, codigo, estado } = req.body;

    if (
        !id_terminal ||
        !codigo ||
        !codigo.trim() ||
        !estado ||
        !estado.trim()
    ) {
        return res.status(400).json({
            mensaje: 'La terminal, el código y el estado son obligatorios'
        });
    }

    const sql = `
        UPDATE puertas
        SET id_terminal = ?, codigo = ?, estado = ?
        WHERE id_puerta = ?
    `;

    conexion.query(
        sql,
        [id_terminal, codigo.trim(), estado.trim(), id],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al actualizar la puerta',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Puerta no encontrada'
                });
            }

            res.json({
                mensaje: 'Puerta actualizada correctamente'
            });
        }
    );
});

// ELIMINAR PUERTA
app.delete('/api/puertas/:id', (req, res) => {
    const { id } = req.params;

    const sql = `
        DELETE FROM puertas
        WHERE id_puerta = ?
    `;

    conexion.query(sql, [id], (error, resultado) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al eliminar la puerta. Puede estar relacionada con vuelos.',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: 'Puerta no encontrada'
            });
        }

        res.json({
            mensaje: 'Puerta eliminada correctamente'
        });
    });
});

// ==========================================

// ==========================================
// AERONAVES - CRUD COMPLETO
// ==========================================

// CONSULTAR TODAS LAS AERONAVES
app.get('/api/aeronaves', (req, res) => {
    const sql = `
        SELECT
            a.id_aeronave,
            a.id_aerolinea,
            al.nombre AS aerolinea,
            a.modelo,
            a.matricula,
            a.capacidad
        FROM aeronaves a
        INNER JOIN aerolineas al
            ON a.id_aerolinea = al.id_aerolinea
        ORDER BY a.id_aeronave ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar aeronaves',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UNA AERONAVE POR ID
app.get('/api/aeronaves/:id', (req, res) => {
    const { id } = req.params;

    const sql = `
        SELECT
            a.id_aeronave,
            a.id_aerolinea,
            al.nombre AS aerolinea,
            a.modelo,
            a.matricula,
            a.capacidad
        FROM aeronaves a
        INNER JOIN aerolineas al
            ON a.id_aerolinea = al.id_aerolinea
        WHERE a.id_aeronave = ?
    `;

    conexion.query(sql, [id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar la aeronave',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Aeronave no encontrada'
            });
        }

        res.json(resultados[0]);
    });
});

// AGREGAR AERONAVE
app.post('/api/aeronaves', (req, res) => {
    const { id_aerolinea, modelo, matricula, capacidad } = req.body;

    if (
        !id_aerolinea ||
        !modelo ||
        !modelo.trim() ||
        !matricula ||
        !matricula.trim() ||
        capacidad === undefined ||
        capacidad === null ||
        capacidad === '' ||
        !Number.isInteger(Number(capacidad)) ||
        Number(capacidad) < 1
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos con datos válidos'
        });
    }

    const sql = `
        INSERT INTO aeronaves
        (id_aerolinea, modelo, matricula, capacidad)
        VALUES (?, ?, ?, ?)
    `;

    conexion.query(
        sql,
        [
            id_aerolinea,
            modelo.trim(),
            matricula.trim(),
            Number(capacidad)
        ],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al registrar la aeronave. Verifica que la matrícula no esté registrada.',
                    error: error.message
                });
            }

            res.status(201).json({
                mensaje: 'Aeronave agregada correctamente',
                id_aeronave: resultado.insertId
            });
        }
    );
});

// EDITAR AERONAVE
app.put('/api/aeronaves/:id', (req, res) => {
    const { id } = req.params;
    const { id_aerolinea, modelo, matricula, capacidad } = req.body;

    if (
        !id_aerolinea ||
        !modelo ||
        !modelo.trim() ||
        !matricula ||
        !matricula.trim() ||
        capacidad === undefined ||
        capacidad === null ||
        capacidad === '' ||
        !Number.isInteger(Number(capacidad)) ||
        Number(capacidad) < 1
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos con datos válidos'
        });
    }

    const sql = `
        UPDATE aeronaves
        SET
            id_aerolinea = ?,
            modelo = ?,
            matricula = ?,
            capacidad = ?
        WHERE id_aeronave = ?
    `;

    conexion.query(
        sql,
        [
            id_aerolinea,
            modelo.trim(),
            matricula.trim(),
            Number(capacidad),
            id
        ],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al actualizar la aeronave. Verifica que la matrícula no esté registrada en otra aeronave.',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Aeronave no encontrada'
                });
            }

            res.json({
                mensaje: 'Aeronave actualizada correctamente'
            });
        }
    );
});

// ELIMINAR AERONAVE
app.delete('/api/aeronaves/:id', (req, res) => {
    const { id } = req.params;

    const sql = `
        DELETE FROM aeronaves
        WHERE id_aeronave = ?
    `;

    conexion.query(sql, [id], (error, resultado) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al eliminar la aeronave. Puede estar relacionada con vuelos.',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: 'Aeronave no encontrada'
            });
        }

        res.json({
            mensaje: 'Aeronave eliminada correctamente'
        });
    });
});

// ==========================================
// ASIGNACIONES DE PUERTAS A VUELOS
// ==========================================

// CONSULTAR TODAS LAS ASIGNACIONES
app.get('/api/vuelo-puertas', (req, res) => {
    const sql = `
        SELECT
            vp.id_vuelo_puerta,
            vp.id_vuelo,
            v.codigo_vuelo,
            vp.id_puerta,
            p.codigo AS codigo_puerta,
            vp.tipo_operacion
        FROM vuelo_puertas vp
        INNER JOIN vuelos v
            ON vp.id_vuelo = v.id_vuelo
        INNER JOIN puertas p
            ON vp.id_puerta = p.id_puerta
        ORDER BY vp.id_vuelo_puerta ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar asignaciones de puertas',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UNA ASIGNACIÓN
app.get('/api/vuelo-puertas/:id', (req, res) => {
    const { id } = req.params;

    conexion.query(
        `SELECT * FROM vuelo_puertas WHERE id_vuelo_puerta = ?`,
        [id],
        (error, resultados) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al consultar asignación',
                    error: error.message
                });
            }

            if (resultados.length === 0) {
                return res.status(404).json({
                    mensaje: 'Asignación no encontrada'
                });
            }

            res.json(resultados[0]);
        }
    );
});

// REGISTRAR UNA ASIGNACIÓN
app.post('/api/vuelo-puertas', (req, res) => {
    const { id_vuelo, id_puerta, tipo_operacion } = req.body;

    if (
        !Number.isInteger(Number(id_vuelo)) ||
        Number(id_vuelo) <= 0 ||
        !Number.isInteger(Number(id_puerta)) ||
        Number(id_puerta) <= 0 ||
        !tipo_operacion ||
        !String(tipo_operacion).trim() ||
        String(tipo_operacion).trim().length > 20
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos correctamente. El tipo de operación admite máximo 20 caracteres.'
        });
    }

    const sql = `
        INSERT INTO vuelo_puertas
        (id_vuelo, id_puerta, tipo_operacion)
        VALUES (?, ?, ?)
    `;

    conexion.query(
        sql,
        [id_vuelo, id_puerta, tipo_operacion.trim()],
        (error, resultado) => {
            if (error) {
                if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                    return res.status(400).json({
                        mensaje: 'El vuelo o la puerta seleccionados no existen'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al registrar asignación',
                    error: error.message
                });
            }

            res.status(201).json({
                mensaje: 'Asignación registrada correctamente',
                id_vuelo_puerta: resultado.insertId
            });
        }
    );
});

// ACTUALIZAR UNA ASIGNACIÓN
app.put('/api/vuelo-puertas/:id', (req, res) => {
    const { id } = req.params;
    const { id_vuelo, id_puerta, tipo_operacion } = req.body;

    if (
        !Number.isInteger(Number(id_vuelo)) ||
        Number(id_vuelo) <= 0 ||
        !Number.isInteger(Number(id_puerta)) ||
        Number(id_puerta) <= 0 ||
        !tipo_operacion ||
        !String(tipo_operacion).trim() ||
        String(tipo_operacion).trim().length > 20
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos correctamente. El tipo de operación admite máximo 20 caracteres.'
        });
    }

    const sql = `
        UPDATE vuelo_puertas
        SET id_vuelo = ?,
            id_puerta = ?,
            tipo_operacion = ?
        WHERE id_vuelo_puerta = ?
    `;

    conexion.query(
        sql,
        [id_vuelo, id_puerta, tipo_operacion.trim(), id],
        (error, resultado) => {
            if (error) {
                if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                    return res.status(400).json({
                        mensaje: 'El vuelo o la puerta seleccionados no existen'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al actualizar asignación',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Asignación no encontrada'
                });
            }

            res.json({
                mensaje: 'Asignación actualizada correctamente'
            });
        }
    );
});

// ELIMINAR UNA ASIGNACIÓN
app.delete('/api/vuelo-puertas/:id', (req, res) => {
    const { id } = req.params;

    conexion.query(
        `DELETE FROM vuelo_puertas WHERE id_vuelo_puerta = ?`,
        [id],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al eliminar asignación',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Asignación no encontrada'
                });
            }

            res.json({
                mensaje: 'Asignación eliminada correctamente'
            });
        }
    );
});

// ==========================================

// VUELOS
// ==========================================

// CONSULTAR TODOS LOS VUELOS
app.get('/api/vuelos', (req, res) => {
    const sql = `
        SELECT
            v.id_vuelo,
            v.codigo_vuelo,
            v.id_aerolinea,
            v.id_aeronave,
            v.aeropuerto_origen,
            v.aeropuerto_destino,
            al.nombre AS aerolinea,
            a.modelo AS aeronave,
            ao.nombre AS nombre_origen,
            ad.nombre AS nombre_destino,
            v.fecha_salida,
            v.fecha_llegada,
            v.estado
        FROM vuelos v
        INNER JOIN aerolineas al
            ON v.id_aerolinea = al.id_aerolinea
        INNER JOIN aeronaves a
            ON v.id_aeronave = a.id_aeronave
        INNER JOIN aeropuertos ao
            ON v.aeropuerto_origen = ao.id_aeropuerto
        INNER JOIN aeropuertos ad
            ON v.aeropuerto_destino = ad.id_aeropuerto
        ORDER BY v.id_vuelo ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar vuelos',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UN VUELO POR ID
app.get('/api/vuelos/:id', (req, res) => {
    const { id } = req.params;

    const sql = `
        SELECT
            v.id_vuelo,
            v.codigo_vuelo,
            v.id_aerolinea,
            v.id_aeronave,
            v.aeropuerto_origen,
            v.aeropuerto_destino,
            al.nombre AS aerolinea,
            a.modelo AS aeronave,
            ao.nombre AS nombre_origen,
            ad.nombre AS nombre_destino,
            v.fecha_salida,
            v.fecha_llegada,
            v.estado
        FROM vuelos v
        INNER JOIN aerolineas al
            ON v.id_aerolinea = al.id_aerolinea
        INNER JOIN aeronaves a
            ON v.id_aeronave = a.id_aeronave
        INNER JOIN aeropuertos ao
            ON v.aeropuerto_origen = ao.id_aeropuerto
        INNER JOIN aeropuertos ad
            ON v.aeropuerto_destino = ad.id_aeropuerto
        WHERE v.id_vuelo = ?
    `;

    conexion.query(sql, [id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar el vuelo',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Vuelo no encontrado'
            });
        }

        res.json(resultados[0]);
    });
});

// REGISTRAR UN VUELO
app.post('/api/vuelos', (req, res) => {
    const {
        codigo_vuelo,
        id_aerolinea,
        id_aeronave,
        aeropuerto_origen,
        aeropuerto_destino,
        fecha_salida,
        fecha_llegada,
        estado
    } = req.body;

    if (
        !codigo_vuelo ||
        !id_aerolinea ||
        !id_aeronave ||
        !aeropuerto_origen ||
        !aeropuerto_destino ||
        !fecha_salida ||
        !fecha_llegada ||
        !estado
    ) {
        return res.status(400).json({
            mensaje: 'Todos los campos son obligatorios'
        });
    }

    if (Number(aeropuerto_origen) === Number(aeropuerto_destino)) {
        return res.status(400).json({
            mensaje: 'El aeropuerto de origen y destino deben ser diferentes'
        });
    }

    if (
        isNaN(new Date(fecha_salida).getTime()) ||
        isNaN(new Date(fecha_llegada).getTime()) ||
        new Date(fecha_llegada) <= new Date(fecha_salida)
    ) {
        return res.status(400).json({
            mensaje: 'La fecha de llegada debe ser posterior a la fecha de salida'
        });
    }

    const sql = `
        INSERT INTO vuelos (
            codigo_vuelo,
            id_aerolinea,
            id_aeronave,
            aeropuerto_origen,
            aeropuerto_destino,
            fecha_salida,
            fecha_llegada,
            estado
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const valores = [
        codigo_vuelo.trim(),
        id_aerolinea,
        id_aeronave,
        aeropuerto_origen,
        aeropuerto_destino,
        fecha_salida,
        fecha_llegada,
        estado
    ];

    conexion.query(sql, valores, (error, resultado) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al registrar el vuelo',
                error: error.message
            });
        }

        res.status(201).json({
            mensaje: 'Vuelo registrado correctamente',
            id_vuelo: resultado.insertId
        });
    });
});

// ACTUALIZAR UN VUELO
app.put('/api/vuelos/:id', (req, res) => {
    const { id } = req.params;

    const {
        codigo_vuelo,
        id_aerolinea,
        id_aeronave,
        aeropuerto_origen,
        aeropuerto_destino,
        fecha_salida,
        fecha_llegada,
        estado
    } = req.body;

    if (
        !codigo_vuelo ||
        !id_aerolinea ||
        !id_aeronave ||
        !aeropuerto_origen ||
        !aeropuerto_destino ||
        !fecha_salida ||
        !fecha_llegada ||
        !estado
    ) {
        return res.status(400).json({
            mensaje: 'Todos los campos son obligatorios'
        });
    }

    if (Number(aeropuerto_origen) === Number(aeropuerto_destino)) {
        return res.status(400).json({
            mensaje: 'El aeropuerto de origen y destino deben ser diferentes'
        });
    }

    if (
        isNaN(new Date(fecha_salida).getTime()) ||
        isNaN(new Date(fecha_llegada).getTime()) ||
        new Date(fecha_llegada) <= new Date(fecha_salida)
    ) {
        return res.status(400).json({
            mensaje: 'La fecha de llegada debe ser posterior a la fecha de salida'
        });
    }

    const sql = `
        UPDATE vuelos
        SET
            codigo_vuelo = ?,
            id_aerolinea = ?,
            id_aeronave = ?,
            aeropuerto_origen = ?,
            aeropuerto_destino = ?,
            fecha_salida = ?,
            fecha_llegada = ?,
            estado = ?
        WHERE id_vuelo = ?
    `;

    const valores = [
        codigo_vuelo.trim(),
        id_aerolinea,
        id_aeronave,
        aeropuerto_origen,
        aeropuerto_destino,
        fecha_salida,
        fecha_llegada,
        estado,
        id
    ];

    conexion.query(sql, valores, (error, resultado) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al actualizar el vuelo',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: 'Vuelo no encontrado'
            });
        }

        res.json({
            mensaje: 'Vuelo actualizado correctamente'
        });
    });
});

// ELIMINAR UN VUELO
app.delete('/api/vuelos/:id', (req, res) => {
    const { id } = req.params;

    const sql = `
        DELETE FROM vuelos
        WHERE id_vuelo = ?
    `;

    conexion.query(sql, [id], (error, resultado) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al eliminar el vuelo. Puede estar relacionado con otros registros.',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: 'Vuelo no encontrado'
            });
        }

        res.json({
            mensaje: 'Vuelo eliminado correctamente'
        });
    });
});

// ==========================================
// PASAJEROS - CRUD COMPLETO
// ==========================================

app.get('/api/pasajeros', (req, res) => {
    const sql = `
        SELECT
            id_pasajero,
            nombres,
            apellidos,
            fecha_nacimiento,
            documento,
            nacionalidad,
            correo
        FROM pasajeros
        ORDER BY id_pasajero ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar pasajeros',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

app.get('/api/pasajeros/:id', (req, res) => {
    const sql = `
        SELECT
            id_pasajero,
            nombres,
            apellidos,
            fecha_nacimiento,
            documento,
            nacionalidad,
            correo
        FROM pasajeros
        WHERE id_pasajero = ?
    `;

    conexion.query(sql, [req.params.id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar pasajero',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Pasajero no encontrado'
            });
        }

        res.json(resultados[0]);
    });
});

app.post('/api/pasajeros', (req, res) => {
    let {
        nombres,
        apellidos,
        fecha_nacimiento,
        documento,
        nacionalidad,
        correo
    } = req.body;

    nombres = typeof nombres === 'string' ? nombres.trim() : '';
    apellidos = typeof apellidos === 'string' ? apellidos.trim() : '';
    documento = typeof documento === 'string' ? documento.trim() : '';
    nacionalidad = typeof nacionalidad === 'string' ? nacionalidad.trim() : '';
    correo = typeof correo === 'string' ? correo.trim() : '';

    if (
        !nombres ||
        !apellidos ||
        !fecha_nacimiento ||
        !documento ||
        !nacionalidad
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos obligatorios'
        });
    }

    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        return res.status(400).json({
            mensaje: 'El correo electrónico no es válido'
        });
    }

    const sql = `
        INSERT INTO pasajeros
        (nombres, apellidos, fecha_nacimiento, documento, nacionalidad, correo)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    conexion.query(sql, [
        nombres,
        apellidos,
        fecha_nacimiento,
        documento,
        nacionalidad,
        correo || null
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'El documento o correo ya está registrado'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al registrar pasajero',
                error: error.message
            });
        }

        res.status(201).json({
            mensaje: 'Pasajero registrado correctamente',
            id_pasajero: resultado.insertId
        });
    });
});

app.put('/api/pasajeros/:id', (req, res) => {
    let {
        nombres,
        apellidos,
        fecha_nacimiento,
        documento,
        nacionalidad,
        correo
    } = req.body;

    nombres = typeof nombres === 'string' ? nombres.trim() : '';
    apellidos = typeof apellidos === 'string' ? apellidos.trim() : '';
    documento = typeof documento === 'string' ? documento.trim() : '';
    nacionalidad = typeof nacionalidad === 'string' ? nacionalidad.trim() : '';
    correo = typeof correo === 'string' ? correo.trim() : '';

    if (
        !nombres ||
        !apellidos ||
        !fecha_nacimiento ||
        !documento ||
        !nacionalidad
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos obligatorios'
        });
    }

    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        return res.status(400).json({
            mensaje: 'El correo electrónico no es válido'
        });
    }

    const sql = `
        UPDATE pasajeros
        SET
            nombres = ?,
            apellidos = ?,
            fecha_nacimiento = ?,
            documento = ?,
            nacionalidad = ?,
            correo = ?
        WHERE id_pasajero = ?
    `;

    conexion.query(sql, [
        nombres,
        apellidos,
        fecha_nacimiento,
        documento,
        nacionalidad,
        correo || null,
        req.params.id
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'El documento o correo ya pertenece a otro pasajero'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al actualizar pasajero',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return conexion.query(
                'SELECT id_pasajero FROM pasajeros WHERE id_pasajero = ?',
                [req.params.id],
                (errorConsulta, filas) => {
                    if (errorConsulta) {
                        return res.status(500).json({
                            mensaje: 'Error al verificar pasajero',
                            error: errorConsulta.message
                        });
                    }

                    if (filas.length === 0) {
                        return res.status(404).json({
                            mensaje: 'Pasajero no encontrado'
                        });
                    }

                    res.json({
                        mensaje: 'Los datos del pasajero no cambiaron'
                    });
                }
            );
        }

        res.json({
            mensaje: 'Pasajero actualizado correctamente'
        });
    });
});

app.delete('/api/pasajeros/:id', (req, res) => {
    conexion.query(
        'DELETE FROM pasajeros WHERE id_pasajero = ?',
        [req.params.id],
        (error, resultado) => {
            if (error) {
                if (
                    error.code === 'ER_ROW_IS_REFERENCED_2' ||
                    error.code === 'ER_ROW_IS_REFERENCED'
                ) {
                    return res.status(409).json({
                        mensaje: 'No se puede eliminar este pasajero porque tiene reservaciones relacionadas'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al eliminar pasajero',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Pasajero no encontrado'
                });
            }

            res.json({
                mensaje: 'Pasajero eliminado correctamente'
            });
        }
    );
});

// ==========================================
// AEROLÍNEAS - CRUD COMPLETO
// ==========================================

app.get('/api/aerolineas', (req, res) => {
    const sql = `
        SELECT
            id_aerolinea,
            nombre,
            codigo_iata,
            pais,
            telefono
        FROM aerolineas
        ORDER BY id_aerolinea ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar aerolíneas',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

app.get('/api/aerolineas/:id', (req, res) => {
    const sql = `
        SELECT
            id_aerolinea,
            nombre,
            codigo_iata,
            pais,
            telefono
        FROM aerolineas
        WHERE id_aerolinea = ?
    `;

    conexion.query(sql, [req.params.id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar la aerolínea',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Aerolínea no encontrada'
            });
        }

        res.json(resultados[0]);
    });
});

app.post('/api/aerolineas', (req, res) => {
    let { nombre, codigo_iata, pais, telefono } = req.body;

    nombre = typeof nombre === 'string' ? nombre.trim() : '';
    codigo_iata = typeof codigo_iata === 'string'
        ? codigo_iata.trim().toUpperCase()
        : '';
    pais = typeof pais === 'string' ? pais.trim() : '';
    telefono = typeof telefono === 'string' ? telefono.trim() : '';

    if (!nombre || !codigo_iata || !pais) {
        return res.status(400).json({
            mensaje: 'Nombre, código IATA y país son obligatorios'
        });
    }

    if (codigo_iata.length !== 2) {
        return res.status(400).json({
            mensaje: 'El código IATA debe tener exactamente 2 caracteres'
        });
    }

    const sql = `
        INSERT INTO aerolineas
        (nombre, codigo_iata, pais, telefono)
        VALUES (?, ?, ?, ?)
    `;

    conexion.query(sql, [
        nombre,
        codigo_iata,
        pais,
        telefono || null
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'Ese código IATA ya está registrado'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al registrar aerolínea',
                error: error.message
            });
        }

        res.status(201).json({
            mensaje: 'Aerolínea registrada correctamente',
            id_aerolinea: resultado.insertId
        });
    });
});

app.put('/api/aerolineas/:id', (req, res) => {
    let { nombre, codigo_iata, pais, telefono } = req.body;

    nombre = typeof nombre === 'string' ? nombre.trim() : '';
    codigo_iata = typeof codigo_iata === 'string'
        ? codigo_iata.trim().toUpperCase()
        : '';
    pais = typeof pais === 'string' ? pais.trim() : '';
    telefono = typeof telefono === 'string' ? telefono.trim() : '';

    if (!nombre || !codigo_iata || !pais) {
        return res.status(400).json({
            mensaje: 'Nombre, código IATA y país son obligatorios'
        });
    }

    if (codigo_iata.length !== 2) {
        return res.status(400).json({
            mensaje: 'El código IATA debe tener exactamente 2 caracteres'
        });
    }

    const sql = `
        UPDATE aerolineas
        SET
            nombre = ?,
            codigo_iata = ?,
            pais = ?,
            telefono = ?
        WHERE id_aerolinea = ?
    `;

    conexion.query(sql, [
        nombre,
        codigo_iata,
        pais,
        telefono || null,
        req.params.id
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'Ese código IATA ya está registrado'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al actualizar aerolínea',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return conexion.query(
                'SELECT id_aerolinea FROM aerolineas WHERE id_aerolinea = ?',
                [req.params.id],
                (errorConsulta, filas) => {
                    if (errorConsulta) {
                        return res.status(500).json({
                            mensaje: 'Error al verificar aerolínea',
                            error: errorConsulta.message
                        });
                    }

                    if (filas.length === 0) {
                        return res.status(404).json({
                            mensaje: 'Aerolínea no encontrada'
                        });
                    }

                    res.json({
                        mensaje: 'Los datos de la aerolínea no cambiaron'
                    });
                }
            );
        }

        res.json({
            mensaje: 'Aerolínea actualizada correctamente'
        });
    });
});

app.delete('/api/aerolineas/:id', (req, res) => {
    conexion.query(
        'DELETE FROM aerolineas WHERE id_aerolinea = ?',
        [req.params.id],
        (error, resultado) => {
            if (error) {
                if (
                    error.code === 'ER_ROW_IS_REFERENCED_2' ||
                    error.code === 'ER_ROW_IS_REFERENCED'
                ) {
                    return res.status(409).json({
                        mensaje: 'No se puede eliminar esta aerolínea porque tiene aeronaves o vuelos relacionados'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al eliminar aerolínea',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Aerolínea no encontrada'
                });
            }

            res.json({
                mensaje: 'Aerolínea eliminada correctamente'
            });
        }
    );
});

// ==========================================
// RESERVACIONES
// ==========================================

app.get('/api/reservaciones', (req, res) => {
    const sql = `
        SELECT
            r.id_reservacion,
            r.id_pasajero,
            CONCAT(p.nombres, ' ', p.apellidos) AS pasajero,
            r.fecha_reservacion,
            r.estado
        FROM reservaciones r
        INNER JOIN pasajeros p
            ON r.id_pasajero = p.id_pasajero
        ORDER BY r.id_reservacion ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar reservaciones',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

app.post('/api/reservaciones', (req, res) => {
    const { id_pasajero, estado } = req.body;
    const estadosPermitidos = ['Pendiente', 'Confirmada', 'Cancelada'];

    if (!id_pasajero || !estadosPermitidos.includes(estado)) {
        return res.status(400).json({
            mensaje: 'Selecciona un pasajero y un estado válido'
        });
    }

    const sql = `
        INSERT INTO reservaciones (id_pasajero, estado)
        VALUES (?, ?)
    `;

    conexion.query(sql, [id_pasajero, estado], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                return res.status(400).json({
                    mensaje: 'El pasajero seleccionado no existe'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al registrar reservación',
                error: error.message
            });
        }

        res.status(201).json({
            mensaje: 'Reservación registrada correctamente',
            id_reservacion: resultado.insertId
        });
    });
});

app.put('/api/reservaciones/:id', (req, res) => {
    const { estado } = req.body;
    const estadosPermitidos = ['Pendiente', 'Confirmada', 'Cancelada'];

    if (!estadosPermitidos.includes(estado)) {
        return res.status(400).json({
            mensaje: 'El estado seleccionado no es válido'
        });
    }

    const sql = `
        UPDATE reservaciones
        SET estado = ?
        WHERE id_reservacion = ?
    `;

    conexion.query(sql, [estado, req.params.id], (error, resultado) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al actualizar reservación',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return conexion.query(
                'SELECT id_reservacion FROM reservaciones WHERE id_reservacion = ?',
                [req.params.id],
                (errorConsulta, filas) => {
                    if (errorConsulta) {
                        return res.status(500).json({
                            mensaje: 'Error al verificar reservación',
                            error: errorConsulta.message
                        });
                    }

                    if (filas.length === 0) {
                        return res.status(404).json({
                            mensaje: 'Reservación no encontrada'
                        });
                    }

                    res.json({
                        mensaje: 'El estado de la reservación no cambió'
                    });
                }
            );
        }

        res.json({
            mensaje: 'Reservación actualizada correctamente'
        });
    });
});

app.delete('/api/reservaciones/:id', (req, res) => {
    conexion.query(
        'DELETE FROM reservaciones WHERE id_reservacion = ?',
        [req.params.id],
        (error, resultado) => {
            if (error) {
                if (
                    error.code === 'ER_ROW_IS_REFERENCED_2' ||
                    error.code === 'ER_ROW_IS_REFERENCED'
                ) {
                    return res.status(409).json({
                        mensaje: 'No se puede eliminar esta reservación porque tiene boletos o pagos relacionados'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al eliminar reservación',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Reservación no encontrada'
                });
            }

            res.json({
                mensaje: 'Reservación eliminada correctamente'
            });
        }
    );
});

// ==========================================
// BOLETOS - CRUD COMPLETO
// ==========================================

app.get('/api/boletos', (req, res) => {
    const sql = `
        SELECT
            b.id_boleto,
            b.id_reservacion,
            CONCAT(p.nombres, ' ', p.apellidos) AS pasajero,
            b.id_vuelo,
            v.codigo_vuelo,
            b.asiento,
            b.clase,
            b.precio
        FROM boletos b
        INNER JOIN reservaciones r
            ON b.id_reservacion = r.id_reservacion
        INNER JOIN pasajeros p
            ON r.id_pasajero = p.id_pasajero
        INNER JOIN vuelos v
            ON b.id_vuelo = v.id_vuelo
        ORDER BY b.id_boleto ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar boletos',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

app.get('/api/boletos/:id', (req, res) => {
    const sql = `
        SELECT
            id_boleto,
            id_reservacion,
            id_vuelo,
            asiento,
            clase,
            precio
        FROM boletos
        WHERE id_boleto = ?
    `;

    conexion.query(sql, [req.params.id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar boleto',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Boleto no encontrado'
            });
        }

        res.json(resultados[0]);
    });
});

app.post('/api/boletos', (req, res) => {
    let { id_reservacion, id_vuelo, asiento, clase, precio } = req.body;

    const reservacion = Number(id_reservacion);
    const vuelo = Number(id_vuelo);
    const costo = Number(precio);

    asiento = typeof asiento === 'string'
        ? asiento.trim().toUpperCase()
        : '';

    clase = typeof clase === 'string' ? clase.trim() : '';

    if (
        !Number.isInteger(reservacion) ||
        reservacion <= 0 ||
        !Number.isInteger(vuelo) ||
        vuelo <= 0 ||
        !asiento ||
        !clase ||
        !Number.isFinite(costo) ||
        costo <= 0
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos correctamente. El precio debe ser mayor que cero.'
        });
    }

    const sql = `
        INSERT INTO boletos
        (id_reservacion, id_vuelo, asiento, clase, precio)
        VALUES (?, ?, ?, ?, ?)
    `;

    conexion.query(sql, [
        reservacion,
        vuelo,
        asiento,
        clase,
        costo
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                return res.status(400).json({
                    mensaje: 'La reservación o el vuelo seleccionado no existe'
                });
            }

            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'El boleto ya existe o el asiento está ocupado'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al registrar boleto',
                error: error.message
            });
        }

        res.status(201).json({
            mensaje: 'Boleto registrado correctamente',
            id_boleto: resultado.insertId
        });
    });
});

app.put('/api/boletos/:id', (req, res) => {
    let { id_reservacion, id_vuelo, asiento, clase, precio } = req.body;

    const reservacion = Number(id_reservacion);
    const vuelo = Number(id_vuelo);
    const costo = Number(precio);

    asiento = typeof asiento === 'string'
        ? asiento.trim().toUpperCase()
        : '';

    clase = typeof clase === 'string' ? clase.trim() : '';

    if (
        !Number.isInteger(reservacion) ||
        reservacion <= 0 ||
        !Number.isInteger(vuelo) ||
        vuelo <= 0 ||
        !asiento ||
        !clase ||
        !Number.isFinite(costo) ||
        costo <= 0
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos correctamente. El precio debe ser mayor que cero.'
        });
    }

    const sql = `
        UPDATE boletos
        SET
            id_reservacion = ?,
            id_vuelo = ?,
            asiento = ?,
            clase = ?,
            precio = ?
        WHERE id_boleto = ?
    `;

    conexion.query(sql, [
        reservacion,
        vuelo,
        asiento,
        clase,
        costo,
        req.params.id
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                return res.status(400).json({
                    mensaje: 'La reservación o el vuelo seleccionado no existe'
                });
            }

            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'El asiento ya está ocupado o el boleto está duplicado'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al actualizar boleto',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return conexion.query(
                'SELECT id_boleto FROM boletos WHERE id_boleto = ?',
                [req.params.id],
                (errorConsulta, filas) => {
                    if (errorConsulta) {
                        return res.status(500).json({
                            mensaje: 'Error al verificar boleto',
                            error: errorConsulta.message
                        });
                    }

                    if (filas.length === 0) {
                        return res.status(404).json({
                            mensaje: 'Boleto no encontrado'
                        });
                    }

                    res.json({
                        mensaje: 'Los datos del boleto no cambiaron'
                    });
                }
            );
        }

        res.json({
            mensaje: 'Boleto actualizado correctamente'
        });
    });
});

app.delete('/api/boletos/:id', (req, res) => {
    conexion.query(
        'DELETE FROM boletos WHERE id_boleto = ?',
        [req.params.id],
        (error, resultado) => {
            if (error) {
                if (
                    error.code === 'ER_ROW_IS_REFERENCED_2' ||
                    error.code === 'ER_ROW_IS_REFERENCED'
                ) {
                    return res.status(409).json({
                        mensaje: 'No se puede eliminar este boleto porque tiene equipajes relacionados'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al eliminar boleto',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Boleto no encontrado'
                });
            }

            res.json({
                mensaje: 'Boleto eliminado correctamente'
            });
        }
    );
});

// ==========================================
// EQUIPAJES - CRUD COMPLETO
// ==========================================

app.get('/api/equipajes', (req, res) => {
    const sql = `
        SELECT
            e.id_equipaje,
            e.id_boleto,
            e.codigo_etiqueta,
            CONCAT(p.nombres, ' ', p.apellidos) AS pasajero,
            v.codigo_vuelo,
            e.peso_kg,
            e.estado
        FROM equipajes e
        INNER JOIN boletos b
            ON e.id_boleto = b.id_boleto
        INNER JOIN reservaciones r
            ON b.id_reservacion = r.id_reservacion
        INNER JOIN pasajeros p
            ON r.id_pasajero = p.id_pasajero
        INNER JOIN vuelos v
            ON b.id_vuelo = v.id_vuelo
        ORDER BY e.id_equipaje ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar equipajes',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

app.get('/api/equipajes/:id', (req, res) => {
    const sql = `
        SELECT *
        FROM equipajes
        WHERE id_equipaje = ?
    `;

    conexion.query(sql, [req.params.id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar equipaje',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Equipaje no encontrado'
            });
        }

        res.json(resultados[0]);
    });
});

app.post('/api/equipajes', (req, res) => {
    let { id_boleto, codigo_etiqueta, peso_kg, estado } = req.body;

    codigo_etiqueta = typeof codigo_etiqueta === 'string'
        ? codigo_etiqueta.trim()
        : '';

    estado = typeof estado === 'string' ? estado.trim() : '';

    const peso = Number(peso_kg);
    const boleto = Number(id_boleto);

    if (
        !Number.isInteger(boleto) ||
        boleto <= 0 ||
        !codigo_etiqueta ||
        !estado ||
        !Number.isFinite(peso) ||
        peso <= 0
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos correctamente'
        });
    }

    const sql = `
        INSERT INTO equipajes
        (id_boleto, codigo_etiqueta, peso_kg, estado)
        VALUES (?, ?, ?, ?)
    `;

    conexion.query(sql, [
        boleto,
        codigo_etiqueta,
        peso,
        estado
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'El código de etiqueta ya está registrado'
                });
            }

            if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                return res.status(400).json({
                    mensaje: 'El boleto seleccionado no existe'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al registrar equipaje',
                error: error.message
            });
        }

        res.status(201).json({
            mensaje: 'Equipaje registrado correctamente',
            id_equipaje: resultado.insertId
        });
    });
});

app.put('/api/equipajes/:id', (req, res) => {
    let { id_boleto, codigo_etiqueta, peso_kg, estado } = req.body;

    codigo_etiqueta = typeof codigo_etiqueta === 'string'
        ? codigo_etiqueta.trim()
        : '';

    estado = typeof estado === 'string' ? estado.trim() : '';

    const peso = Number(peso_kg);
    const boleto = Number(id_boleto);

    if (
        !Number.isInteger(boleto) ||
        boleto <= 0 ||
        !codigo_etiqueta ||
        !estado ||
        !Number.isFinite(peso) ||
        peso <= 0
    ) {
        return res.status(400).json({
            mensaje: 'Completa todos los campos correctamente'
        });
    }

    const sql = `
        UPDATE equipajes
        SET
            id_boleto = ?,
            codigo_etiqueta = ?,
            peso_kg = ?,
            estado = ?
        WHERE id_equipaje = ?
    `;

    conexion.query(
        sql,
        [boleto, codigo_etiqueta, peso, estado, req.params.id],
        (error, resultado) => {
            if (error) {
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        mensaje: 'El código de etiqueta ya está registrado'
                    });
                }

                if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                    return res.status(400).json({
                        mensaje: 'El boleto seleccionado no existe'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al actualizar equipaje',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return conexion.query(
                    'SELECT id_equipaje FROM equipajes WHERE id_equipaje = ?',
                    [req.params.id],
                    (errorConsulta, filas) => {
                        if (errorConsulta) {
                            return res.status(500).json({
                                mensaje: 'Error al verificar equipaje',
                                error: errorConsulta.message
                            });
                        }

                        if (filas.length === 0) {
                            return res.status(404).json({
                                mensaje: 'Equipaje no encontrado'
                            });
                        }

                        res.json({
                            mensaje: 'Los datos del equipaje no cambiaron'
                        });
                    }
                );
            }

            res.json({
                mensaje: 'Equipaje actualizado correctamente'
            });
        }
    );
});

app.delete('/api/equipajes/:id', (req, res) => {
    conexion.query(
        'DELETE FROM equipajes WHERE id_equipaje = ?',
        [req.params.id],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al eliminar equipaje',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Equipaje no encontrado'
                });
            }

            res.json({
                mensaje: 'Equipaje eliminado correctamente'
            });
        }
    );
});

// ==========================================

// PAGOS - CRUD COMPLETO
// ==========================================

const metodosPagoPermitidos = ['Tarjeta', 'Transferencia', 'Efectivo'];
const estadosPagoPermitidos = ['Pendiente', 'Aprobado', 'Rechazado'];

function normalizarFechaPago(fecha) {
    if (typeof fecha !== 'string' || !fecha.trim()) {
        return null;
    }

    const valor = fecha.trim();

    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(valor)) {
        return null;
    }

    return valor.replace('T', ' ').length === 16
        ? valor.replace('T', ' ') + ':00'
        : valor.replace('T', ' ');
}

function validarDatosPago(body) {
    const idReservacion = Number(body.id_reservacion);
    const monto = Number(body.monto);
    const metodoPago = typeof body.metodo_pago === 'string'
        ? body.metodo_pago.trim()
        : '';
    const estado = typeof body.estado === 'string'
        ? body.estado.trim()
        : '';
    const fechaPago = body.fecha_pago
        ? normalizarFechaPago(body.fecha_pago)
        : null;

    if (!Number.isInteger(idReservacion) || idReservacion <= 0) {
        return { error: 'Selecciona una reservación válida' };
    }

    if (!Number.isFinite(monto) || monto <= 0) {
        return { error: 'El monto debe ser mayor que cero' };
    }

    if (!metodosPagoPermitidos.includes(metodoPago)) {
        return { error: 'Selecciona un método de pago válido' };
    }

    if (!estadosPagoPermitidos.includes(estado)) {
        return { error: 'Selecciona un estado de pago válido' };
    }

    if (body.fecha_pago && !fechaPago) {
        return { error: 'La fecha de pago no tiene un formato válido' };
    }

    return {
        datos: {
            idReservacion,
            monto,
            metodoPago,
            estado,
            fechaPago
        }
    };
}

// CONSULTAR TODOS LOS PAGOS
app.get('/api/pagos', (req, res) => {
    const sql = `
        SELECT
            pg.id_pago,
            pg.id_reservacion,
            CONCAT(p.nombres, ' ', p.apellidos) AS pasajero,
            pg.fecha_pago,
            pg.monto,
            pg.metodo_pago,
            pg.estado
        FROM pagos pg
        INNER JOIN reservaciones r
            ON pg.id_reservacion = r.id_reservacion
        INNER JOIN pasajeros p
            ON r.id_pasajero = p.id_pasajero
        ORDER BY pg.id_pago ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar pagos',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UN PAGO
app.get('/api/pagos/:id', (req, res) => {
    const sql = `
        SELECT
            pg.id_pago,
            pg.id_reservacion,
            CONCAT(p.nombres, ' ', p.apellidos) AS pasajero,
            pg.fecha_pago,
            pg.monto,
            pg.metodo_pago,
            pg.estado
        FROM pagos pg
        INNER JOIN reservaciones r
            ON pg.id_reservacion = r.id_reservacion
        INNER JOIN pasajeros p
            ON r.id_pasajero = p.id_pasajero
        WHERE pg.id_pago = ?
    `;

    conexion.query(sql, [req.params.id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar el pago',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Pago no encontrado'
            });
        }

        res.json(resultados[0]);
    });
});

// REGISTRAR UN PAGO
app.post('/api/pagos', (req, res) => {
    const validacion = validarDatosPago(req.body);

    if (validacion.error) {
        return res.status(400).json({ mensaje: validacion.error });
    }

    const {
        idReservacion,
        monto,
        metodoPago,
        estado,
        fechaPago
    } = validacion.datos;

    const sql = fechaPago
        ? `INSERT INTO pagos
           (id_reservacion, fecha_pago, monto, metodo_pago, estado)
           VALUES (?, ?, ?, ?, ?)`
        : `INSERT INTO pagos
           (id_reservacion, monto, metodo_pago, estado)
           VALUES (?, ?, ?, ?)`;

    const valores = fechaPago
        ? [idReservacion, fechaPago, monto, metodoPago, estado]
        : [idReservacion, monto, metodoPago, estado];

    conexion.query(sql, valores, (error, resultado) => {
        if (error) {
            if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                return res.status(400).json({
                    mensaje: 'La reservación seleccionada no existe'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al registrar el pago',
                error: error.message
            });
        }

        res.status(201).json({
            mensaje: 'Pago registrado correctamente',
            id_pago: resultado.insertId
        });
    });
});

// EDITAR UN PAGO
app.put('/api/pagos/:id', (req, res) => {
    const validacion = validarDatosPago(req.body);

    if (validacion.error) {
        return res.status(400).json({ mensaje: validacion.error });
    }

    const {
        idReservacion,
        monto,
        metodoPago,
        estado,
        fechaPago
    } = validacion.datos;

    const sql = `
        UPDATE pagos
        SET
            id_reservacion = ?,
            fecha_pago = COALESCE(?, fecha_pago),
            monto = ?,
            metodo_pago = ?,
            estado = ?
        WHERE id_pago = ?
    `;

    conexion.query(sql, [
        idReservacion,
        fechaPago,
        monto,
        metodoPago,
        estado,
        req.params.id
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                return res.status(400).json({
                    mensaje: 'La reservación seleccionada no existe'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al actualizar el pago',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return conexion.query(
                'SELECT id_pago FROM pagos WHERE id_pago = ?',
                [req.params.id],
                (errorConsulta, filas) => {
                    if (errorConsulta) {
                        return res.status(500).json({
                            mensaje: 'Error al verificar el pago',
                            error: errorConsulta.message
                        });
                    }

                    if (filas.length === 0) {
                        return res.status(404).json({
                            mensaje: 'Pago no encontrado'
                        });
                    }

                    res.json({
                        mensaje: 'Los datos del pago no cambiaron'
                    });
                }
            );
        }

        res.json({
            mensaje: 'Pago actualizado correctamente'
        });
    });
});

// ELIMINAR UN PAGO
app.delete('/api/pagos/:id', (req, res) => {
    conexion.query(
        'DELETE FROM pagos WHERE id_pago = ?',
        [req.params.id],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al eliminar el pago',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Pago no encontrado'
                });
            }

            res.json({
                mensaje: 'Pago eliminado correctamente'
            });
        }
    );
});

// ==========================================

 // ==========================================
 // EMPLEADOS - CRUD COMPLETO
 // ==========================================

function validarEmpleado(body) {
    const nombres = typeof body.nombres === 'string'
        ? body.nombres.trim()
        : '';

    const apellidos = typeof body.apellidos === 'string'
        ? body.apellidos.trim()
        : '';

    const puesto = typeof body.puesto === 'string'
        ? body.puesto.trim()
        : '';

    const correo = typeof body.correo === 'string'
        ? body.correo.trim().toLowerCase()
        : '';

    const fecha = typeof body.fecha_contratacion === 'string'
        ? body.fecha_contratacion.trim()
        : '';

    if (!nombres || !apellidos || !puesto || !correo || !fecha) {
        return {
            error: 'Completa todos los campos obligatorios'
        };
    }

    if (nombres.length > 80 || apellidos.length > 100 || puesto.length > 60 || correo.length > 120) {
        return {
            error: 'Uno o más campos superan la longitud permitida'
        };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        return {
            error: 'El correo electrónico no es válido'
        };
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
        return {
            error: 'La fecha de contratación no es válida'
        };
    }

    const fechaComprobacion = new Date(`${fecha}T00:00:00`);

    if (
        Number.isNaN(fechaComprobacion.getTime()) ||
        fechaComprobacion.toISOString().slice(0, 10) !== fecha
    ) {
        return {
            error: 'La fecha de contratación no existe'
        };
    }

    return {
        datos: {
            nombres,
            apellidos,
            puesto,
            correo,
            fecha
        }
    };
}

// CONSULTAR TODOS LOS EMPLEADOS
app.get('/api/empleados', (req, res) => {
    const sql = `
        SELECT
            id_empleado,
            nombres,
            apellidos,
            puesto,
            correo,
            fecha_contratacion
        FROM empleados
        ORDER BY id_empleado ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar empleados',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UN EMPLEADO
app.get('/api/empleados/:id', (req, res) => {
    const sql = `
        SELECT
            id_empleado,
            nombres,
            apellidos,
            puesto,
            correo,
            fecha_contratacion
        FROM empleados
        WHERE id_empleado = ?
    `;

    conexion.query(sql, [req.params.id], (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar empleado',
                error: error.message
            });
        }

        if (resultados.length === 0) {
            return res.status(404).json({
                mensaje: 'Empleado no encontrado'
            });
        }

        res.json(resultados[0]);
    });
});

// REGISTRAR EMPLEADO
app.post('/api/empleados', (req, res) => {
    const validacion = validarEmpleado(req.body);

    if (validacion.error) {
        return res.status(400).json({
            mensaje: validacion.error
        });
    }

    const {
        nombres,
        apellidos,
        puesto,
        correo,
        fecha
    } = validacion.datos;

    const sql = `
        INSERT INTO empleados
        (nombres, apellidos, puesto, correo, fecha_contratacion)
        VALUES (?, ?, ?, ?, ?)
    `;

    conexion.query(sql, [
        nombres,
        apellidos,
        puesto,
        correo,
        fecha
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'Ese correo electrónico ya está registrado'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al registrar empleado',
                error: error.message
            });
        }

        res.status(201).json({
            mensaje: 'Empleado registrado correctamente',
            id_empleado: resultado.insertId
        });
    });
});

// EDITAR EMPLEADO
app.put('/api/empleados/:id', (req, res) => {
    const validacion = validarEmpleado(req.body);

    if (validacion.error) {
        return res.status(400).json({
            mensaje: validacion.error
        });
    }

    const {
        nombres,
        apellidos,
        puesto,
        correo,
        fecha
    } = validacion.datos;

    const sql = `
        UPDATE empleados
        SET
            nombres = ?,
            apellidos = ?,
            puesto = ?,
            correo = ?,
            fecha_contratacion = ?
        WHERE id_empleado = ?
    `;

    conexion.query(sql, [
        nombres,
        apellidos,
        puesto,
        correo,
        fecha,
        req.params.id
    ], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'Ese correo electrónico ya pertenece a otro empleado'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al actualizar empleado',
                error: error.message
            });
        }

        if (resultado.affectedRows === 0) {
            return conexion.query(
                'SELECT id_empleado FROM empleados WHERE id_empleado = ?',
                [req.params.id],
                (errorConsulta, filas) => {
                    if (errorConsulta) {
                        return res.status(500).json({
                            mensaje: 'Error al verificar empleado',
                            error: errorConsulta.message
                        });
                    }

                    if (filas.length === 0) {
                        return res.status(404).json({
                            mensaje: 'Empleado no encontrado'
                        });
                    }

                    return res.json({
                        mensaje: 'Los datos del empleado no cambiaron'
                    });
                }
            );
        }

        res.json({
            mensaje: 'Empleado actualizado correctamente'
        });
    });
});

// ELIMINAR EMPLEADO
app.delete('/api/empleados/:id', (req, res) => {
    conexion.query(
        'DELETE FROM empleados WHERE id_empleado = ?',
        [req.params.id],
        (error, resultado) => {
            if (error) {
                if (
                    error.code === 'ER_ROW_IS_REFERENCED_2' ||
                    error.code === 'ER_ROW_IS_REFERENCED'
                ) {
                    return res.status(409).json({
                        mensaje: 'No se puede eliminar este empleado porque tiene asignaciones o especialidades relacionadas'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al eliminar empleado',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Empleado no encontrado'
                });
            }

            res.json({
                mensaje: 'Empleado eliminado correctamente'
            });
        }
    );
});

// ==========================================

// ==========================================
// ASIGNACIONES DE EMPLEADOS A VUELOS
// ==========================================

// CONSULTAR TODAS LAS ASIGNACIONES
app.get('/api/empleado-vuelo', (req, res) => {
    const sql = `
        SELECT
            id_empleado_vuelo,
            id_empleado,
            id_vuelo,
            funcion
        FROM empleado_vuelo
        ORDER BY id_empleado_vuelo ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar asignaciones',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UNA ASIGNACIÓN
app.get('/api/empleado-vuelo/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            mensaje: 'ID de asignación no válido'
        });
    }

    conexion.query(
        'SELECT * FROM empleado_vuelo WHERE id_empleado_vuelo = ?',
        [id],
        (error, resultados) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al consultar la asignación',
                    error: error.message
                });
            }

            if (resultados.length === 0) {
                return res.status(404).json({
                    mensaje: 'Asignación no encontrada'
                });
            }

            res.json(resultados[0]);
        }
    );
});

// REGISTRAR UNA ASIGNACIÓN
app.post('/api/empleado-vuelo', (req, res) => {
    const id_empleado = Number(req.body.id_empleado);
    const id_vuelo = Number(req.body.id_vuelo);
    const funcion = String(req.body.funcion || '').trim();

    if (
        !Number.isInteger(id_empleado) || id_empleado <= 0 ||
        !Number.isInteger(id_vuelo) || id_vuelo <= 0 ||
        !funcion
    ) {
        return res.status(400).json({
            mensaje: 'Selecciona un empleado, un vuelo y escribe la función'
        });
    }

    if (funcion.length > 60) {
        return res.status(400).json({
            mensaje: 'La función no debe superar los 60 caracteres'
        });
    }

    const sql = `
        INSERT INTO empleado_vuelo
        (id_empleado, id_vuelo, funcion)
        VALUES (?, ?, ?)
    `;

    conexion.query(
        sql,
        [id_empleado, id_vuelo, funcion],
        (error, resultado) => {
            if (error) {
                if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                    return res.status(400).json({
                        mensaje: 'El empleado o el vuelo seleccionado no existe'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al registrar la asignación',
                    error: error.message
                });
            }

            res.status(201).json({
                mensaje: 'Asignación registrada correctamente',
                id_empleado_vuelo: resultado.insertId
            });
        }
    );
});

// EDITAR UNA ASIGNACIÓN
app.put('/api/empleado-vuelo/:id', (req, res) => {
    const id = Number(req.params.id);
    const id_empleado = Number(req.body.id_empleado);
    const id_vuelo = Number(req.body.id_vuelo);
    const funcion = String(req.body.funcion || '').trim();

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            mensaje: 'ID de asignación no válido'
        });
    }

    if (
        !Number.isInteger(id_empleado) || id_empleado <= 0 ||
        !Number.isInteger(id_vuelo) || id_vuelo <= 0 ||
        !funcion
    ) {
        return res.status(400).json({
            mensaje: 'Selecciona un empleado, un vuelo y escribe la función'
        });
    }

    if (funcion.length > 60) {
        return res.status(400).json({
            mensaje: 'La función no debe superar los 60 caracteres'
        });
    }

    const sql = `
        UPDATE empleado_vuelo
        SET id_empleado = ?, id_vuelo = ?, funcion = ?
        WHERE id_empleado_vuelo = ?
    `;

    conexion.query(
        sql,
        [id_empleado, id_vuelo, funcion, id],
        (error, resultado) => {
            if (error) {
                if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                    return res.status(400).json({
                        mensaje: 'El empleado o el vuelo seleccionado no existe'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al actualizar la asignación',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Asignación no encontrada'
                });
            }

            res.json({
                mensaje: 'Asignación actualizada correctamente'
            });
        }
    );
});

// ELIMINAR UNA ASIGNACIÓN
app.delete('/api/empleado-vuelo/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            mensaje: 'ID de asignación no válido'
        });
    }

    conexion.query(
        'DELETE FROM empleado_vuelo WHERE id_empleado_vuelo = ?',
        [id],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al eliminar la asignación',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Asignación no encontrada'
                });
            }

            res.json({
                mensaje: 'Asignación eliminada correctamente'
            });
        }
    );
});

// ==========================================

 // ==========================================
// ESPECIALIDADES
// ==========================================

// CONSULTAR TODAS LAS ESPECIALIDADES
app.get('/api/especialidades', (req, res) => {
    const sql = `
        SELECT id_especialidad, nombre, descripcion
        FROM especialidades
        ORDER BY id_especialidad ASC
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar especialidades',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// CONSULTAR UNA ESPECIALIDAD
app.get('/api/especialidades/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            mensaje: 'ID de especialidad no válido'
        });
    }

    conexion.query(
        'SELECT * FROM especialidades WHERE id_especialidad = ?',
        [id],
        (error, resultados) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al consultar la especialidad',
                    error: error.message
                });
            }

            if (resultados.length === 0) {
                return res.status(404).json({
                    mensaje: 'Especialidad no encontrada'
                });
            }

            res.json(resultados[0]);
        }
    );
});

// REGISTRAR ESPECIALIDAD
app.post('/api/especialidades', (req, res) => {
    const nombre = String(req.body.nombre || '').trim();
    const descripcion = String(req.body.descripcion || '').trim();

    if (!nombre) {
        return res.status(400).json({
            mensaje: 'El nombre de la especialidad es obligatorio'
        });
    }

    if (nombre.length > 80) {
        return res.status(400).json({
            mensaje: 'El nombre no debe superar los 80 caracteres'
        });
    }

    if (descripcion.length > 200) {
        return res.status(400).json({
            mensaje: 'La descripción no debe superar los 200 caracteres'
        });
    }

    const sql = `
        INSERT INTO especialidades (nombre, descripcion)
        VALUES (?, ?)
    `;

    conexion.query(sql, [nombre, descripcion || null], (error, resultado) => {
        if (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                    mensaje: 'Ya existe una especialidad con ese nombre'
                });
            }

            return res.status(500).json({
                mensaje: 'Error al registrar especialidad',
                error: error.message
            });
        }

        res.status(201).json({
            mensaje: 'Especialidad registrada correctamente',
            id_especialidad: resultado.insertId
        });
    });
});

// EDITAR ESPECIALIDAD
app.put('/api/especialidades/:id', (req, res) => {
    const id = Number(req.params.id);
    const nombre = String(req.body.nombre || '').trim();
    const descripcion = String(req.body.descripcion || '').trim();

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            mensaje: 'ID de especialidad no válido'
        });
    }

    if (!nombre) {
        return res.status(400).json({
            mensaje: 'El nombre de la especialidad es obligatorio'
        });
    }

    if (nombre.length > 80 || descripcion.length > 200) {
        return res.status(400).json({
            mensaje: 'Revisa la longitud del nombre o la descripción'
        });
    }

    const sql = `
        UPDATE especialidades
        SET nombre = ?, descripcion = ?
        WHERE id_especialidad = ?
    `;

    conexion.query(
        sql,
        [nombre, descripcion || null, id],
        (error, resultado) => {
            if (error) {
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        mensaje: 'Ya existe otra especialidad con ese nombre'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al actualizar especialidad',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Especialidad no encontrada'
                });
            }

            res.json({
                mensaje: 'Especialidad actualizada correctamente'
            });
        }
    );
});

// ELIMINAR ESPECIALIDAD
app.delete('/api/especialidades/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            mensaje: 'ID de especialidad no válido'
        });
    }

    conexion.query(
        'DELETE FROM especialidades WHERE id_especialidad = ?',
        [id],
        (error, resultado) => {
            if (error) {
                if (
                    error.code === 'ER_ROW_IS_REFERENCED_2' ||
                    error.code === 'ER_ROW_IS_REFERENCED'
                ) {
                    return res.status(409).json({
                        mensaje: 'No se puede eliminar esta especialidad porque está asignada a uno o más empleados'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al eliminar especialidad',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'Especialidad no encontrada'
                });
            }

            res.json({
                mensaje: 'Especialidad eliminada correctamente'
            });
        }
    );
});

// ==========================================

// ==========================================
// ESPECIALIDADES DE CADA EMPLEADO
// ==========================================

// CONSULTAR TODAS LAS CERTIFICACIONES
app.get('/api/empleado-especialidad', (req, res) => {
    const sql = `
        SELECT
            ee.id_empleado,
            CONCAT(e.nombres, ' ', e.apellidos) AS empleado,
            ee.id_especialidad,
            es.nombre AS especialidad,
            DATE_FORMAT(ee.fecha_certificacion, '%Y-%m-%d') AS fecha_certificacion
        FROM empleado_especialidad ee
        INNER JOIN empleados e
            ON ee.id_empleado = e.id_empleado
        INNER JOIN especialidades es
            ON ee.id_especialidad = es.id_especialidad
        ORDER BY ee.id_empleado, ee.id_especialidad
    `;

    conexion.query(sql, (error, resultados) => {
        if (error) {
            return res.status(500).json({
                mensaje: 'Error al consultar certificaciones',
                error: error.message
            });
        }

        res.json(resultados);
    });
});

// REGISTRAR UNA CERTIFICACIÓN
app.post('/api/empleado-especialidad', (req, res) => {
    const { id_empleado, id_especialidad, fecha_certificacion } = req.body;

    if (
        !Number.isInteger(Number(id_empleado)) ||
        Number(id_empleado) <= 0 ||
        !Number.isInteger(Number(id_especialidad)) ||
        Number(id_especialidad) <= 0 ||
        !fecha_certificacion ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha_certificacion)
    ) {
        return res.status(400).json({
            mensaje: 'Proporciona un empleado, especialidad y fecha válidos'
        });
    }

    const sql = `
        INSERT INTO empleado_especialidad
        (id_empleado, id_especialidad, fecha_certificacion)
        VALUES (?, ?, ?)
    `;

    conexion.query(
        sql,
        [id_empleado, id_especialidad, fecha_certificacion],
        (error, resultado) => {
            if (error) {
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        mensaje: 'Este empleado ya tiene registrada esa especialidad'
                    });
                }

                if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                    return res.status(400).json({
                        mensaje: 'El empleado o la especialidad no existen'
                    });
                }

                return res.status(500).json({
                    mensaje: 'Error al registrar la certificación',
                    error: error.message
                });
            }

            res.status(201).json({
                mensaje: 'Certificación registrada correctamente'
            });
        }
    );
});

// ACTUALIZAR LA FECHA DE CERTIFICACIÓN
app.put('/api/empleado-especialidad/:id_empleado/:id_especialidad', (req, res) => {
    const { id_empleado, id_especialidad } = req.params;
    const { fecha_certificacion } = req.body;

    if (
        !Number.isInteger(Number(id_empleado)) ||
        Number(id_empleado) <= 0 ||
        !Number.isInteger(Number(id_especialidad)) ||
        Number(id_especialidad) <= 0 ||
        !fecha_certificacion ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha_certificacion)
    ) {
        return res.status(400).json({
            mensaje: 'Proporciona una fecha válida'
        });
    }

    const sql = `
        UPDATE empleado_especialidad
        SET fecha_certificacion = ?
        WHERE id_empleado = ?
        AND id_especialidad = ?
    `;

    conexion.query(
        sql,
        [fecha_certificacion, id_empleado, id_especialidad],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al actualizar la certificación',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'No se encontró la certificación'
                });
            }

            res.json({
                mensaje: 'Certificación actualizada correctamente'
            });
        }
    );
});

// ELIMINAR UNA CERTIFICACIÓN
app.delete('/api/empleado-especialidad/:id_empleado/:id_especialidad', (req, res) => {
    const { id_empleado, id_especialidad } = req.params;

    if (
        !Number.isInteger(Number(id_empleado)) ||
        Number(id_empleado) <= 0 ||
        !Number.isInteger(Number(id_especialidad)) ||
        Number(id_especialidad) <= 0
    ) {
        return res.status(400).json({
            mensaje: 'Los identificadores no son válidos'
        });
    }

    const sql = `
        DELETE FROM empleado_especialidad
        WHERE id_empleado = ?
        AND id_especialidad = ?
    `;

    conexion.query(
        sql,
        [id_empleado, id_especialidad],
        (error, resultado) => {
            if (error) {
                return res.status(500).json({
                    mensaje: 'Error al eliminar la certificación',
                    error: error.message
                });
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: 'No se encontró la certificación'
                });
            }

            res.json({
                mensaje: 'Certificación eliminada correctamente'
            });
        }
    );
});

// ==========================================
// RUTA PARA DIRECCIONES NO ENCONTRADAS
// ==========================================

app.use((req, res) => {
    res.status(404).json({
        mensaje: 'La ruta solicitada no existe'
    });
});

// ==========================================
// INICIAR SERVIDOR
// ==========================================

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
