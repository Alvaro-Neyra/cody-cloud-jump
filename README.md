# Cody Cloud Jump

Juego de plataformas 2.5D para el AWS Hackathon de Código Facilito. Cody recorre tres niveles con diez puertas AWS y un banco de quince preguntas. Cada puerta plantea cuatro respuestas y da 15 segundos para responder. Los aciertos activan puentes y conceden doble salto Lambda o escudo IAM. Las monedas, el avance y las rachas suman puntos.

## Jugar en local

Con Node.js 20 o superior, ejecuta desde la raíz del proyecto:

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
```

Usa **A/D** o **←/→** para moverte y **Espacio**, **W** o **↑** para saltar. Los botones táctiles permiten mantener una dirección mientras saltas. Durante un quiz puedes responder con los botones o con las teclas **1–4**.

Sin `VITE_API_URL`, el ranking se guarda en el navegador. Para configurar una API, copia `frontend/.env.example` a `frontend/.env.local` y completa la URL base. Si vas a probar la API desde otro origen, configura ese origen en el parámetro `FrontendOrigin` de SAM.

El Cody procedural se genera con Three.js a partir de `cody.png`. Para usar un modelo externo, crea `frontend/public/models/`, coloca allí `cody.glb` y reinicia Vite o recompila. El modelo debe tener el frente hacia `+X`. El juego lo centra, ajusta su altura, añade sombras y mantiene las animaciones del contenedor.

## Compilar

```sh
npm --prefix frontend run build
npm --prefix backend ci
npm --prefix backend run build
```

Los resultados quedan en `frontend/dist` y `backend/dist`. El backend se empaqueta con compatibilidad con Node.js 20 y se ejecuta en Node.js 22 en AWS Lambda. AWS retiró el soporte de Node.js 20 en abril de 2026. [Política de runtimes de AWS Lambda](https://docs.aws.amazon.com/lambda/latest/dg/runtime-support-policy.html)

## Publicar en AWS

Usa el perfil `aws-dev`, la región seleccionada `us-east-2` y el nombre de stack `cody-cloud-jump`. El proyecto utiliza DynamoDB bajo demanda con límites de capacidad y limita las solicitudes públicas en API Gateway. Consulta AWS Settings → Billing para ver el uso del plan gratuito.

1. En [Amplify Hosting](https://us-east-2.console.aws.amazon.com/amplify/apps), conecta la rama `main` del repositorio de GitHub. Autoriza la aplicación GitHub de Amplify para ese repositorio. Configura `AMPLIFY_MONOREPO_APP_ROOT=frontend`. El archivo `amplify.yml` define el build.
2. Compila el backend y ejecuta SAM desde `backend/`. Cambia el ejemplo de `FrontendOrigin` por el origen HTTPS que asignó Amplify.

   ```sh
   npm ci
   npm run build
   sam build --template-file template.yaml
   sam deploy --stack-name cody-cloud-jump --resolve-s3 --capabilities CAPABILITY_IAM --region us-east-2 --profile aws-dev --parameter-overrides FrontendOrigin=https://main.ejemplo.amplifyapp.com
   ```

3. Copia la salida `ApiUrl` del stack a `VITE_API_URL` en Amplify y ejecuta el build de `main`.

## Ranking

`GET /ranking` devuelve hasta diez partidas. El índice `TopRanking` prioriza puntaje descendente y tiempo ascendente. El índice se actualiza de forma asíncrona.

`POST /ranking` recibe `nombreJugador`, `puntaje`, `tiempoSegundos` y `nivelAlcanzado`. Lambda valida los valores, asigna la fecha y guarda la partida en `CodyCloudJumpRanking`. La cabecera opcional `Idempotency-Key` admite un UUID y permite reintentar un envío sin duplicarlo. El ranking público valida los datos enviados y el navegador calcula los puntajes.
