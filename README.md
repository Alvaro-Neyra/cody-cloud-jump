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

1. Crea una aplicación web de despliegue manual en [Amplify Hosting](https://us-east-2.console.aws.amazon.com/amplify/apps) con la rama `main`. GitHub Actions enviará allí el ZIP compilado.
2. Compila el backend y ejecuta SAM desde `backend/`. Cambia el ejemplo de `FrontendOrigin` por el origen HTTPS que asignó Amplify. En el stack existente, si actualizas el origen, envía la plantilla SAM nuevamente para regenerar CORS.

   ```sh
   npm ci
   npm run build
   sam build --template-file template.yaml
   sam deploy --stack-name cody-cloud-jump --resolve-s3 --capabilities CAPABILITY_IAM --region us-east-2 --profile aws-dev --parameter-overrides FrontendOrigin=https://main.ejemplo.amplifyapp.com
   ```

3. Despliega `backend/github-deploy.yaml` con CloudFormation y `CAPABILITY_NAMED_IAM`. Indica el ID de Amplify y la identidad del repositorio en OIDC. Usa `dueño@id/nombre@id` si el repositorio utiliza un identificador inmutable y `dueño/nombre` si usa el formato anterior. Activa `CreateProvider=true` al crear el proveedor OIDC por primera vez en el proyecto. El rol limita el acceso a la rama `main` del repositorio y a la rama correspondiente en Amplify. [Identidades OIDC de GitHub](https://docs.github.com/en/actions/reference/security/oidc#immutable-subject-claims)
4. En GitHub Actions, configura `CODY_AMPLIFY_APP_ID`, `CODY_API_URL` y `CODY_AWS_ROLE_ARN` con el ID de Amplify y las salidas `ApiUrl` y `RoleArn` si publicas en otra instalación. El flujo `Publicar en AWS Amplify` se ejecuta al subir cambios del frontend a `main`. También puedes iniciarlo desde la pestaña Actions.

## Ranking

`GET /ranking` devuelve hasta diez partidas. El índice `TopRanking` prioriza puntaje descendente y tiempo ascendente. El índice se actualiza de forma asíncrona.

`POST /ranking` recibe `nombreJugador`, `puntaje`, `tiempoSegundos` y `nivelAlcanzado`. Lambda valida los valores, asigna la fecha y guarda la partida en `CodyCloudJumpRanking`. La cabecera opcional `Idempotency-Key` admite un UUID y permite reintentar un envío sin duplicarlo. El ranking público valida los datos enviados y el navegador calcula los puntajes.
