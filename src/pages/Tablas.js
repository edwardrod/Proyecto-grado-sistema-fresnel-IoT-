import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { parseISO, isAfter, isBefore } from 'date-fns';
import { Line } from 'react-chartjs-2';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

function Tablas() {
  const [datos, setDatos] = useState([]);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [agrupamiento, setAgrupamiento] = useState("minuto");
  const [sistemaActivo, setSistemaActivo] = useState(true);

  const cargarDatos = () => {
    axios.get('http://192.168.68.109:5000/api/datos')
      .then(response => {
        const datosOrdenados = response.data.sort((a, b) =>
          new Date(b.fecha_hora) - new Date(a.fecha_hora)
        );
        setDatos(datosOrdenados);
      })
      .catch(error => console.error('Error al obtener datos:', error));
  };

  useEffect(() => {
    cargarDatos();
    const intervalo = setInterval(() => {
      cargarDatos();
    }, 60000);
    return () => clearInterval(intervalo);
  }, []);

  const datosFiltrados = datos.filter(item => {
    const fecha = parseISO(item.fecha_hora);
    const inicio = fechaInicio ? new Date(fechaInicio) : null;
    const fin = fechaFin ? new Date(fechaFin) : null;
    return (!inicio || isAfter(fecha, inicio)) && (!fin || isBefore(fecha, fin));
  });

  const cargarEstadoSistema = () => {
    axios.get("http://192.168.68.106:5000/api/estado")
      .then(res => setSistemaActivo(res.data.activo))
      .catch(() => setSistemaActivo(false));
  };

  const toggleSistema = () => {
    axios.post("http://192.168.68.109:5000/api/estado", {
      activo: !sistemaActivo
    }, {
      headers: { 'Content-Type': 'application/json' }
    })
      .then(res => setSistemaActivo(res.data.nuevo_estado))
      .catch(err => console.error("Error al cambiar estado:", err));
  };

  useEffect(() => {
    cargarEstadoSistema();
  }, []);

  const datosOrdenadosAsc = [...datos].sort(
    (a, b) => new Date(a.fecha_hora) - new Date(b.fecha_hora)
  );

const estadisticasPorHora = (() => {
  const agrupado = {};
  datos.forEach(item => {
    const hora = new Date(item.fecha_hora).getHours();
    if (!agrupado[hora]) agrupado[hora] = [];
    agrupado[hora].push(item);
  });

  return Object.keys(agrupado).map(hora => {
    const grupo = agrupado[hora];

    const promedio = campo =>
      (grupo.reduce((sum, val) => sum + (val[campo] || 0), 0) / grupo.length).toFixed(2);

    const promedioPosicion = () => {
      let suma = 0;
      let total = 0;
      grupo.forEach(val => {
        if (val.posiciones_espejos && Array.isArray(val.posiciones_espejos)) {
          val.posiciones_espejos.forEach(p => {
            if (typeof p === 'number') {
              suma += p;
              total += 1;
            }
          });
        }
      });
      return total > 0 ? (suma / total).toFixed(2) : "0";
    };

    return {
      hora,
      temperatura_ambiente: promedio("temperatura_ambiente"),
      temperatura_tubo: promedio("temperatura_tubo"),
      radiacion: promedio("radiacion"),
      posicion: promedioPosicion()
    };
  }).sort((a, b) => a.hora - b.hora);
})();

  // Función para exportar a Excel
  const exportarExcel = () => {
  const datosParaExcel = (fechaInicio || fechaFin ? datosFiltrados : datos).map(d => ({
    "Fecha y Hora": new Date(d.fecha_hora).toLocaleString(),
    "Posición M1 (°)": d.posiciones_espejos?.[0] ?? '-',
    "Posición M2 (°)": d.posiciones_espejos?.[1] ?? '-',
    "Posición M3 (°)": d.posiciones_espejos?.[2] ?? '-',
    "Posición M4 (°)": d.posiciones_espejos?.[3] ?? '-',
    "Posición M5 (°)": d.posiciones_espejos?.[4] ?? '-',
    "Posición M6 (°)": d.posiciones_espejos?.[5] ?? '-',
    "Radiación (W/m²)": d.radiacion,
    "Temp. Ambiente (°C)": d.temperatura_ambiente,
    "Temp. Tubo (°C)": d.temperatura_tubo
  }));

  const hoja = XLSX.utils.json_to_sheet(datosParaExcel);
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "DatosFresnel");
  const excelBuffer = XLSX.write(libro, { bookType: "xlsx", type: "array" });
  const archivo = new Blob([excelBuffer], { type: "application/octet-stream" });
  saveAs(archivo, "datos_fresnel.xlsx");
};

  return (
    <div style={{ padding: '2rem', backgroundColor: '#e5e5e5', minHeight: '100vh' }}>
      <h1>📊 Datos del Sistema Fresnel</h1>

      {/* Filtros */}
      <div style={{ marginBottom: '1rem' }}>
        <label>
          Desde: <input type="datetime-local" onChange={e => setFechaInicio(e.target.value)} />
        </label>
        <label style={{ marginLeft: '1rem' }}>
          Hasta: <input type="datetime-local" onChange={e => setFechaFin(e.target.value)} />
        </label>
      </div>

      {/*Boton de exportar a exccel*/}
      <button
        onClick={exportarExcel}
        style={{
          marginBottom: '1rem',
          padding: '0.5rem 1rem',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          fontWeight: 'bold',
          cursor: 'pointer'
        }}
      >
        📥 Exportar a Excel
      </button>

      {/* Tabla de datos */}
      <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead style={{ background: '#f0f0f0' }}>
          <tr>
            <th>Fecha y Hora</th>
            <th>Posicion M1(°)</th>
            <th>Posicion M2(°)</th>
            <th>Posicion M3(°)</th>
            <th>Posicion M4(°)</th>
            <th>Posicion M5(°)</th>
            <th>Posicion M6(°)</th>
            <th>Radiación (W/m²)</th>
            <th>Temp. Ambiente (°C)</th>
            <th>Temp. Tubo (°C)</th>
          </tr>
        </thead>
        <tbody>
          {(fechaInicio || fechaFin ? datosFiltrados : datos).map((item, index) => (
            <tr key={index}>
              <td>{new Date(item.fecha_hora).toLocaleString()}</td>
              <td>{item.posiciones_espejos?.[0] ?? '-'}</td>
              <td>{item.posiciones_espejos?.[1] ?? '-'}</td>
              <td>{item.posiciones_espejos?.[2] ?? '-'}</td>
              <td>{item.posiciones_espejos?.[3] ?? '-'}</td>
              <td>{item.posiciones_espejos?.[4] ?? '-'}</td>
              <td>{item.posiciones_espejos?.[5] ?? '-'}</td>
              <td>{item.radiacion}</td>
              <td>{item.temperatura_ambiente}</td>
              <td>{item.temperatura_tubo}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Tablas;
