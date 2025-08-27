from pymongo import MongoClient
from datetime import datetime
import random
import time
import requests
from astral.sun import sun
from astral import LocationInfo
import pytz
import math

# MongoDB
client = MongoClient("mongodb+srv://eduarrodcor:Mongobd9878@fresnel-cluster.5ukq4xe.mongodb.net/fresnel_db?retryWrites=true&w=majority&appName=fresnel-cluster")
db = client["fresnel_db"]
coleccion = db["datos_sensores"]

# API OpenWeatherMap (reemplaza por tu API Key real)
API_KEY = "7a957c7ff07de3d49113e4584b5e208d"
CIUDAD = "Medellín"
PAIS = "CO"

# Ubicación para posición solar
loc = LocationInfo("Medellín", "Colombia", "America/Bogota", 6.2607, -75.5906)

# URL del backend para saber si el sistema está activo
API_ESTADO = "http://localhost:5000/api/estado"

def obtener_intervalo():
    try:
        respuesta = requests.get('http://localhost:5000/api/configuracion')
        if respuesta.status_code == 200:
            data = respuesta.json()
            return int(data.get('intervalo_muestreo_segundos', 60))
    except Exception as e:
        print("Error obteniendo intervalo:", e)
    return 60

def obtener_temperatura_ambiente():
    try:
        url = f"http://api.openweathermap.org/data/2.5/weather?q={CIUDAD},{PAIS}&appid={API_KEY}&units=metric"
        response = requests.get(url)
        data = response.json()
        return data['main']['temp']
    except:
        return round(random.uniform(26.0, 32.0), 2)  # fallback
    
    

def simular_temperatura_tubo(temp_ambiente, radiacion_w_m2, hora_actual):
    """
    Simula la temperatura del tubo colector en un sistema Fresnel.

    Parámetros:
        temp_ambiente (float): Temperatura ambiente actual en °C.
        radiacion_w_m2 (float): Radiación solar en W/m².
        hora_actual (int): Hora actual en formato 24h (0-23).

    Retorna:
        float: Temperatura simulada del tubo colector en °C.
    """
    # Coeficiente de concentración solar (6 espejos reflejando)
    factor_concentracion = 6

    # Factor de eficiencia que depende de la hora del día (0 en la noche, 1 al mediodía)
    # Usamos una función coseno invertida para simular el ángulo solar (máximo a las 12:00)
    factor_hora = max(math.cos((hora_actual - 12) * math.pi / 12), 0)

    # Radiación efectiva concentrada
    radiacion_concentrada = radiacion_w_m2 * factor_concentracion * factor_hora

    # Conversión: radiación concentrada se transforma en aumento de temperatura
    # Factor de conversión aproximado: cada 1000 W/m² concentrados aumentan ~40 °C
    incremento_temp = (radiacion_concentrada / 1000) * 40

    # Simulación final: base ambiente + incremento + aleatoriedad pequeña
    temperatura_tubo = temp_ambiente + incremento_temp + random.uniform(-1, 1)

    # Limitar a máximo 120 °C para evitar valores irreales
    return round(min(temperatura_tubo, 120), 2)

def obtener_radiacion_real():
    try:
        now = datetime.now(pytz.timezone("America/Bogota")).replace(minute=0, second=0, microsecond=0)
        fecha_actual = now.strftime('%Y-%m-%d')
        hora_actual = now.strftime('%H:00')

        url = (
            f"https://api.open-meteo.com/v1/forecast?"
            f"latitude=6.2607&longitude=-75.5906&hourly=shortwave_radiation"
            f"&timezone=America%2FBogota&start_date={fecha_actual}&end_date={fecha_actual}"
        )

        response = requests.get(url)
        data = response.json()

        horas = data["hourly"]["time"]
        radiaciones = data["hourly"]["shortwave_radiation"]

        for i, hora in enumerate(horas):
            if hora.endswith(hora_actual):
                return radiaciones[i]

    except Exception as e:
        print("⚠️ Error al obtener radiación real:", e)

    # Fallback si falla el API
    return round(random.uniform(100, 700), 2)

def calcular_posiciones_por_espejo_lateral():
    ahora = datetime.now(pytz.timezone("America/Bogota"))
    s = sun(loc.observer, date=ahora, tzinfo=loc.timezone)
    hora_actual = ahora.hour + ahora.minute / 60
    hora_salida = s['sunrise'].hour + s['sunrise'].minute / 60
    hora_puesta = s['sunset'].hour + s['sunset'].minute / 60

    if hora_actual < hora_salida or hora_actual > hora_puesta:
        return [0] * 6  # noche

    porcentaje_dia = (hora_actual - hora_salida) / (hora_puesta - hora_salida)
    base_angulo = porcentaje_dia * 180  # 0° al amanecer, 180° al atardecer

    espejos = []

    for i in range(6):
        if i < 3:
            # Espejos izquierdos: ajustan con ángulo invertido (menor en la tarde)
            ajuste = -8 + random.uniform(-1.5, 1.5)
        else:
            # Espejos derechos: ajustan con ángulo positivo (mayor en la tarde)
            ajuste = +8 + random.uniform(-1.5, 1.5)

        posicion = round(base_angulo + ajuste, 2)
        posicion = max(0, min(180, posicion))  # limitar entre 0 y 180
        espejos.append(posicion)

    return espejos

while True:
    try:
        response = requests.get(API_ESTADO)
        estado = response.json().get("activo", True)

        if not estado:
            print("⚠️ Sistema detenido. No se insertan datos.")
            time.sleep(10)
            continue
        
    except Exception as e:
        print("❌ Error consultando estado:", e)
        time.sleep(60)
        continue
    
    fecha = datetime.now()

    temp_ambiente = obtener_temperatura_ambiente()
    radiacion = obtener_radiacion_real()
    temp_tubo = simular_temperatura_tubo(temp_ambiente, radiacion, fecha.hour)
    posiciones_espejos = calcular_posiciones_por_espejo_lateral()

    datos = {
        "temperatura_ambiente": temp_ambiente,
        "temperatura_tubo": temp_tubo,
        "radiacion": radiacion,
        "posiciones_espejos": posiciones_espejos,
        "fecha_hora": fecha
    }

    try:
        coleccion.insert_one(datos)
        print(f"✅ Datos insertados: {datos}")
    except Exception as e:
        print("❌ Error al insertar:", e)

    intervalo = obtener_intervalo()
    time.sleep(intervalo)