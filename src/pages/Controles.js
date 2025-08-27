// Importación de dependencias esenciales de React y Axios
import React, { useEffect, useState } from 'react';
import axios from 'axios';

// Función auxiliar para convertir duración en formato HH:MM:SS
const calcularDuracion = (desde) => {
  const ahora = new Date();
  const diffMs = ahora - new Date(desde); // diferencia en milisegundos
  const segundos = Math.floor(diffMs / 1000) % 60;
  const minutos = Math.floor(diffMs / 1000 / 60) % 60;
  const horas = Math.floor(diffMs / 1000 / 60 / 60);

  return `${horas}:${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
};

/**
 * Componente Controles
 * Este componente representa el panel de control del sistema Fresnel.
 * Su función principal es visualizar el estado actual del sistema (activo/inactivo)
 * y permitir encenderlo o apagarlo mediante una petición HTTP al backend.
 */
function Controles() {
  // Estado que indica si el sistema está activo o no
  const [datosSensores, setDatosSensores] = useState(null);
  const [sistemaActivo, setSistemaActivo] = useState(true);
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null);
  const [tiempoEnEstado, setTiempoEnEstado] = useState('00:00:00');
  const [duracionActual, setDuracionActual] = useState('');
  const [intervaloMuestreo, setIntervaloMuestreo] = useState(null);
  const [umbralTemp, setUmbralTemp] = useState(null);
  const [tempTuboActual, setTempTuboActual] = useState(null);

  // Función para cargar el estado actual desde la API
  const cargarEstado = () => {
    axios.get('http://192.168.68.109:5000/api/estado')
      .then(res => {
        setSistemaActivo(res.data.activo);
        setUltimaActualizacion(res.data.ultima_actualizacion);
      })
      .catch(() => {
        setSistemaActivo(false);
        setUltimaActualizacion(null);
        setDuracionActual('-');
      });
  };

  // Cargar configuración actual
  const cargarConfiguracion = () => {
    axios.get('http://192.168.68.109:5000/api/configuracion')
      .then(res => {
        setUmbralTemp(res.data.umbral_temperatura_tubo);
        setIntervaloMuestreo(res.data.intervalo_muestreo_segundos);
      })
      .catch(err => console.error("Error al obtener configuración:", err));
  };


  // useEffect para cargar el estado inicial del sistema al montar el componente
  // Cargar el estado al montar
  useEffect(() => {
    cargarEstado();
    cargarConfiguracion();
  }, []);

  // Cargar estado y configuración
  useEffect(() => {
    axios.get('http://192.168.68.109:5000/api/estado')
      .then(res => {
        setSistemaActivo(res.data.activo);
        setUltimaActualizacion(new Date());
      })
      .catch(() => setSistemaActivo(false));

    // Obtener umbral de temperatura
    axios.get("http://192.168.68.109:5000/api/configuracion")
      .then(res => setUmbralTemp(res.data.umbral_temperatura))
      .catch(() => setUmbralTemp(null));

    // Obtener la última temperatura del tubo
    axios.get("http://192.168.68.109:5000/api/datos")
      .then(res => {
        const datos = res.data;
        if (datos.length > 0) {
          setTempTuboActual(datos[0].temperatura_tubo);
        }
      })
      .catch(() => setTempTuboActual(null));
  }, []);

  useEffect(() => {
  const fetchDatosSensores = () => {
    axios.get("http://192.168.68.109:5000/api/datos")
      .then(res => {
        const ultimo = res.data[0];
        const posiciones = [
  ultimo.posicion_m1,
  ultimo.posicion_m2,
  ultimo.posicion_m3,
  ultimo.posicion_m4,
  ultimo.posicion_m5,
  ultimo.posicion_m6
];

const posicionesNumericas = posiciones.filter(p => typeof p === 'number' && !isNaN(p));

const promedioPosicion = posicionesNumericas.length > 0
  ? (posicionesNumericas.reduce((acc, val) => acc + val, 0) / posicionesNumericas.length).toFixed(2)
  : '---';

        setDatosSensores({
          temperatura_ambiente: ultimo.temperatura_ambiente,
          temperatura_tubo: ultimo.temperatura_tubo,
          radiacion: ultimo.radiacion,
          posicion: promedioPosicion
        });
      })
      .catch(err => {
        console.error("Error al obtener datos de sensores:", err);
        setDatosSensores(null);
      });
  };

  fetchDatosSensores(); // Primera llamada
  const intervalo = setInterval(fetchDatosSensores, 10000); // Cada 10 segundos

  return () => clearInterval(intervalo);
}, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (ultimaActualizacion) {
        const ahora = new Date();
        const diff = new Date(ahora - ultimaActualizacion);
        const tiempoFormateado = diff.toISOString().substr(11, 8);
        setTiempoEnEstado(tiempoFormateado);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [ultimaActualizacion]);

  // Intervalo que actualiza la duración cada segundo
    useEffect(() => {
    const intervalo = setInterval(() => {
      if (ultimaActualizacion) {
        const ahora = new Date();
        const diff = ahora - new Date(ultimaActualizacion);
        const seg = Math.floor(diff / 1000) % 60;
        const min = Math.floor(diff / 60000) % 60;
        const hor = Math.floor(diff / 3600000);
        setDuracionActual(`${hor}:${min.toString().padStart(2, '0')}:${seg.toString().padStart(2, '0')}`);
      }
    }, 1000);
    return () => clearInterval(intervalo);
  }, [ultimaActualizacion]);
  /**
   * Función que permite alternar el estado del sistema (ON/OFF).
   * Envía una solicitud POST al servidor con el nuevo estado deseado.
   */
  const toggleSistema = () => {
    axios.post("http://192.168.68.109:5000/api/estado", {
      activo: !sistemaActivo // Se invierte el estado actual
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    })
    .then(res => {
      setSistemaActivo(res.data.nuevo_estado);
      setUltimaActualizacion(new Date());
    })
    .catch(err => console.error("Error al cambiar estado:", err));
  };

   // Guardar configuración avanzada
  const guardarConfiguracion = () => {
    axios.post('http://192.168.68.109:5000/api/configuracion', {
      umbral_temperatura_tubo: Number(umbralTemp),
      intervalo_muestreo_segundos: Number(intervaloMuestreo)
    })
    .then(() => alert('✅ Configuración actualizada con éxito'))
    .catch(() => alert('⚠️ Error al guardar configuración'));
  };

     return (
    <div style={{ padding: '2rem', backgroundColor: '#e5e5e5', minHeight: '100vh' }}>
      <h1>🧭 Panel de Control del Sistema Fresnel</h1>

      <p><strong>Estado actual:</strong> <span style={{ color: sistemaActivo ? 'green' : 'red' }}>
        ● {sistemaActivo ? "Activo" : "Detenido"}
      </span></p>

      <p><strong>Última actualización:</strong> {ultimaActualizacion?.toLocaleString() ?? '---'}</p>
      <p><strong>Tiempo en estado actual:</strong> {tiempoEnEstado}</p>

      {/* 🔥 Alerta por temperatura alta */}
      {umbralTemp !== null && tempTuboActual !== null && tempTuboActual > umbralTemp && (
        <div style={{
          backgroundColor: '#ffcccc',
          color: '#a80000',
          padding: '1rem',
          border: '1px solid red',
          borderRadius: '5px',
          marginTop: '1rem',
          fontWeight: 'bold'
        }}>
          ⚠️ <strong>Alerta:</strong> La temperatura del tubo ha superado el umbral de {umbralTemp} °C <br />
          Valor actual: {tempTuboActual} °C
        </div>
      )}

      <button
        onClick={toggleSistema}
        style={{
          marginTop: '1.5rem',
          padding: '1rem 2rem',
          backgroundColor: sistemaActivo ? 'green' : 'red',
          color: 'white',
          fontWeight: 'bold',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer'
        }}
      >
        {sistemaActivo ? "🟢 Apagar Sistema" : "🔴 Encender Sistema"}
      </button>
       <hr style={{ margin: '2rem 0' }} />

      <h2>⚙️ Configuración Avanzada</h2>
      <label>
        Umbral temperatura tubo (°C):&nbsp;
        <input
          type="number"
          value={umbralTemp}
          onChange={e => setUmbralTemp(e.target.value)}
        />
      </label>
      <br />
      <label>
        Intervalo de muestreo (segundos):&nbsp;
        <input
          type="number"
          value={intervaloMuestreo}
          onChange={e => setIntervaloMuestreo(e.target.value)}
        />
      </label>
      <br /><br />
      <button
        onClick={guardarConfiguracion}
        style={{
          padding: '0.5rem 1rem',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        💾 Guardar Configuración
      </button>
      <hr style={{ margin: '2rem 0' }} />
      <h3>📊 Valores en tiempo real</h3>
<ul>
  <li>🌡️ Temp. Ambiente: <strong>{datosSensores?.temperatura_ambiente ?? '---'} °C</strong></li>
  <li>🔥 Temp. Tubo: <strong>{datosSensores?.temperatura_tubo ?? '---'} °C</strong></li>
  <li>☀️ Radiación Solar: <strong>{datosSensores?.radiacion ?? '---'} W/m²</strong></li>
  <li>📐 Posición Promedio: <strong>{datosSensores?.posicion ?? '---'}°</strong></li>
</ul>
    </div>
  );
}

export default Controles;