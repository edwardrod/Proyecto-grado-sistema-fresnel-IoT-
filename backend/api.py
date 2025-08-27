from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo import MongoClient
from datetime import datetime

# ---------------------------------------
# Configuración y conexión con MongoDB
# ---------------------------------------
client = MongoClient("mongodb+srv://eduarrodcor:Mongobd9878@fresnel-cluster.5ukq4xe.mongodb.net/fresnel_db?retryWrites=true&w=majority&appName=fresnel-cluster")
db = client["fresnel_db"]
coleccion = db["datos_sensores"]
estado_col = db["estado_sistema"]  # Nueva colección para historial de estado

# Inicializar la aplicación Flask
app = Flask(__name__)  # Corregido: era _name (incorrecto)
CORS(app)

# ------------------------------------------------------------
# Endpoint para obtener los últimos datos del sistema Fresnel
# ------------------------------------------------------------
estado_sistema = {"activo":True}

# Configuración del sistema (estado persistente en memoria)
configuracion = {
    "umbral_temperatura_tubo": 80,  # Valor por defecto
    "intervalo_muestreo_segundos": 60
}

@app.route('/api/configuracion', methods=['GET', 'POST'])
def manejar_configuracion():
    global configuracion
    if request.method == 'POST':
        data = request.json
        configuracion['umbral_temperatura_tubo'] = data.get('umbral_temperatura_tubo', 80)
        configuracion['intervalo_muestreo_segundos'] = data.get('intervalo_muestreo_segundos', 60)
        return jsonify({"success": True, "configuracion": configuracion})
    else:
        return jsonify(configuracion)

@app.route('/api/datos', methods=['GET'])
def obtener_datos():
    datos = list(coleccion.find().sort("fecha_hora", -1))
    for d in datos:
        d["_id"] = str(d["_id"])
        d["fecha_hora"] = d["fecha_hora"].isoformat()
    return jsonify(datos)

# ---------------------------------------------------------------------
# Endpoint para consultar o cambiar el estado del sistema (on/off)
# Incluye detalles como última activación, duración activa/inactiva
# ---------------------------------------------------------------------
@app.route('/api/estado', methods=['GET', 'POST'])
def manejar_estado():
    if request.method == 'POST':
        # Leer nuevo estado desde la petición
        nuevo_estado = request.json.get('activo', True)

        # Guardar en la colección el cambio con timestamp
        estado_col.insert_one({
            "activo": nuevo_estado,
            "fecha": datetime.now()
        })

        return jsonify({"success": True, "nuevo_estado": nuevo_estado})

    else:
        # Consulta: obtener el último cambio de estado
        ultimo_estado = estado_col.find_one(sort=[("fecha", -1)])
        if not ultimo_estado:
            # Si no hay estado aún, devolver estado inicial por defecto
            return jsonify({
                "activo": False,
                "ultima_actualizacion": None,
                "duracion_actual": "Sin información"
            })

        # Calcular duración activa o inactiva
        fecha_ultima = ultimo_estado["fecha"]
        ahora = datetime.now()
        delta = ahora - fecha_ultima
        duracion = str(delta).split(".")[0]  # Ej: "1:25:32"

        return jsonify({
            "activo": ultimo_estado["activo"],
            "ultima_actualizacion": fecha_ultima.isoformat(),
            "duracion_actual": duracion
        })

# -------------------------------------------------
# Inicializar servidor en modo local/Raspberry Pi
# -------------------------------------------------
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)