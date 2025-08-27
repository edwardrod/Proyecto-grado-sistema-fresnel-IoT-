import React from 'react';
import './Inicio.css'; // Asegúrate de crear este archivo o copiar los estilos en línea
import fresnelImg from '../assets/fresnel.png';
import fresnelImg2 from '../assets/fresnel2.png';

function Inicio() {
  return (
    <div className="inicio-container">
      <div className="texto">
        <h1>📡 Sistema Fresnel Inteligente</h1>
        <p>
          El <strong>Sistema Fresnel Inteligente</strong> es una solución de instrumentación virtual desarrollada
          como parte de un proyecto académico en la Universidad de los Llanos. Utiliza tecnologías IoT para monitorear y visualizar
          variables clave asociadas al funcionamiento de un <strong>concentrador térmico tipo Fresnel</strong>.
        </p>
        <p>
          Este sistema permite registrar y analizar en tiempo real variables como:
        </p>
        <ul>
          <li>🌡️ Temperatura ambiente</li>
          <li>🔥 Temperatura del tubo con fluido</li>
          <li>☀️ Radiación solar incidente</li>
          <li>🔄 Posición angular del sistema Fresnel</li>
        </ul>
        <p>
          Los datos recolectados se visualizan a través de una interfaz web responsiva y moderna, que permite el filtrado
          por fecha, la exportación de registros, y la visualización gráfica de tendencias, aportando valor tanto para
          la investigación académica como para aplicaciones en energías renovables.
        </p>
        <p>
          <strong>Objetivo:</strong> Desarrollar un sistema IoT que permita estudiar el comportamiento térmico del
          sistema Fresnel en función de la radiación solar y las condiciones ambientales locales, facilitando la toma
          de decisiones en aplicaciones de eficiencia energética.
        </p>
        <p>
          Este proyecto busca integrar conocimientos de electrónica, programación, energías renovables y análisis de
          datos, promoviendo soluciones sostenibles y tecnológicamente avanzadas para el aprovechamiento de la energía solar térmica.
        </p>
      </div>
      <div className="imagen">
        <img src={fresnelImg} alt="Sistema Fresnel" className="img-fresnel" />
        <img src={fresnelImg2} alt="Sistema Fresnel" className="img-fresnel"/>
      </div>

    </div>
  );
}

export default Inicio;