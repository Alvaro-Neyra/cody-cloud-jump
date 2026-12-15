# Cody Cloud Jump

**Una aventura de plataformas en pixel art para aprender AWS jugando.**

Acompaña a Cody por un archipiélago de islas flotantes. Recoge monedas, supera los saltos y responde preguntas sobre Amazon Web Services para abrir el camino hacia la meta. El juego se creó para el **AWS Hackathon de Código Facilito** y se puede jugar en el navegador desde una computadora o un teléfono.

[**Jugar Cody Cloud Jump**](https://main.d2fwnpz6mbw1xk.amplifyapp.com/)

<p align="center">
  <img src="frontend/src/assets/sky-illustration.png" width="484" alt="Ilustración de Cody en pixel art sobre una isla flotante, rodeado de monedas y nubes">
</p>

## Cómo se juega

1. **Explora las islas.** Empiezas con tres vidas. Salta entre plataformas y recoge monedas para mejorar tu puntaje.
2. **Abre las puertas de AWS.** Cada desafío presenta cuatro opciones y te da **15 segundos** para responder. Un acierto abre el puente, suma puntos y te concede temporalmente el doble salto Lambda o el escudo IAM. Si fallas o se acaba el tiempo, pierdes una vida y puedes leer la explicación de la respuesta.
3. **Llega a la meta.** Encadena aciertos para multiplicar tus puntos. Al terminar la partida puedes guardar tu resultado y compararlo en el **ranking global**. Si dos jugadores empatan en puntos, queda primero quien tardó menos.

En computadora, usa **A/D** o **←/→** para moverte y **Espacio**, **W** o **↑** para saltar. En el teléfono aparecen los controles táctiles. Puedes ajustar la música y los efectos por separado.

## Tres niveles

| Nivel | Qué vas a explorar |
| --- | --- |
| **1. Cómputo y Serverless** | Máquinas virtuales, funciones y contenedores mientras aprendes a abrir los primeros puentes. |
| **2. Datos y Almacenamiento** | Almacenamiento de archivos y bases de datos, con plataformas móviles que ponen a prueba tus saltos. |
| **3. Redes, Seguridad e IA** | Preguntas sobre redes, permisos e inteligencia artificial generativa en el recorrido final. |

## El juego en imágenes

| Partida | Desafío de AWS |
| --- | --- |
| ![Cody junto a dos monedas y una puerta en el primer nivel](docs/capturas/partida.png) | ![Pregunta de AWS con cuatro opciones y un temporizador de 15 segundos](docs/capturas/pregunta.png) |

[Portada](docs/capturas/portada.png) · [Pantalla de carga](docs/capturas/carga.png) · [Partida en móvil](docs/capturas/partida-movil.png)

## Servicios de AWS que hacen posible el juego

| Servicio | Su papel en el juego |
| --- | --- |
| **AWS Amplify Hosting** | Publica el juego para que se pueda jugar desde el navegador. |
| **Amazon API Gateway** | Recibe las solicitudes para consultar el ranking y enviar nuevos puntajes. |
| **AWS Lambda** | Revisa los resultados enviados y procesa las consultas del ranking. |
| **Amazon DynamoDB** | Guarda los resultados que forman la clasificación global. |
| **Amazon CloudWatch Logs** | Permite revisar el funcionamiento del ranking y diagnosticar errores. |
