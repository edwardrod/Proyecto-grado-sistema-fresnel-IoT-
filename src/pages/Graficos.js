import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import { parseISO, isAfter, isBefore } from 'date-fns';

/**
 * Componente gráfico para visualizar variables del sistema Fresnel:
 * - Temperatura ambiente
 * - Temperatura tubo
 * - Radiación solar
 * - Promedio de posiciones de los 6 espejos (M1-M6)
 * 
 * Permite además filtrar por fecha y exportar el gráfico generado como imagen PNG.
 */
function Graficos() {
  const [datos, setDatos] = useState([]);            // Estado: todos los datos recuperados
  const [fechaInicio, setFechaInicio] = useState(''); // Filtro: fecha inicial
  const [fechaFin, setFechaFin] = useState('');       // Filtro: fecha final
  const chartRef = useRef(null);                      // Referencia para exportar la gráfica

  // useEffect para cargar datos desde el backend
  useEffect(() => {
    axios.get('http://192.168.68.109:5000/api/datos')
      .then(response => setDatos(response.data))
      .catch(error => console.error("Error al obtener datos:", error));
  }, []);

  // Filtrar datos según fechas seleccionadas
  const datosFiltrados = datos.filter(item => {
    const fecha = parseISO(item.fecha_hora);
    const inicio = fechaInicio ? new Date(fechaInicio) : null;
    const fin = fechaFin ? new Date(fechaFin) : null;
    return (!inicio || isAfter(fecha, inicio)) && (!fin || isBefore(fecha, fin));
  });

  // Ordenar los datos cronológicamente
  const datosOrdenadosAsc = [...datosFiltrados].sort(
    (a, b) => new Date(a.fecha_hora) - new Date(b.fecha_hora)
  );

  // Función auxiliar para obtener el promedio de las 6 posiciones M1–M6
  const promedioPosiciones = (posiciones) => {
    if (!Array.isArray(posiciones) || posiciones.length === 0) return null;
    const suma = posiciones.reduce((acc, val) => acc + (typeof val === 'number' ? val : 0), 0);
    return parseFloat((suma / posiciones.length).toFixed(2));
  };

  return (
    <div style={{ padding: '2rem', backgroundColor: '#e5e5e5', minHeight: '100vh' }}>
      <h2>📉 Gráficas de Variables</h2>

      {/* Filtros de fecha */}
      <div style={{ marginBottom: '1rem' }}>
        <label>
          Desde: <input type="datetime-local" onChange={e => setFechaInicio(e.target.value)} />
        </label>
        <label style={{ marginLeft: '1rem' }}>
          Hasta: <input type="datetime-local" onChange={e => setFechaFin(e.target.value)} />
        </label>
      </div>

      {/* Botón para exportar la gráfica como imagen PNG */}
      <button
        onClick={() => {
          const chart = chartRef.current;
          const link = document.createElement('a');
          const url = chart?.toBase64Image?.() || chart?.canvas?.toDataURL?.('image/png') || chart?.chart?.toBase64Image?.();

          if (url) {
            link.href = url;
            link.download = 'grafico_sistema_fresnel.png';
            link.click();
          }
        }}
        style={{
          marginBottom: '1rem',
          padding: '0.5rem 1rem',
          backgroundColor: '#b30000',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          fontWeight: 'bold',
          cursor: 'pointer'
        }}
      >
        📥 Exportar gráfico (.png)
      </button>

      {/* Gráfica con Chart.js */}
      <Line
        ref={chartRef}
        data={{
          labels: datosOrdenadosAsc.map(d => new Date(d.fecha_hora).toLocaleTimeString()),
          datasets: [
            {
              label: 'Temp. Ambiente (°C)',
              data: datosOrdenadosAsc.map(d => d.temperatura_ambiente),
              borderColor: 'blue',
              fill: false,
            },
            {
              label: 'Temp. Tubo (°C)',
              data: datosOrdenadosAsc.map(d => d.temperatura_tubo),
              borderColor: 'red',
              fill: false,
            },
            {
              label: 'Radiación (W/m²)',
              data: datosOrdenadosAsc.map(d => d.radiacion),
              borderColor: 'orange',
              fill: false,
            },
            {
              label: 'Posición Promedio (°)',
              data: datosOrdenadosAsc.map(d => promedioPosiciones(d.posiciones_espejos)),
              borderColor: 'green',
              fill: false,
            }
          ]
        }}
        options={{
          responsive: true,
          plugins: {
            legend: {
              position: 'top',
            },
            title: {
              display: true,
              text: 'Variables del sistema Fresnel por hora',
            },
          },
        }}
      />
    </div>
  );
}

export default Graficos;
