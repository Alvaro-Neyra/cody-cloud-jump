export interface Question {
  text: string;
  answers: readonly [string, string, string, string];
  correct: number;
  explanation: string;
}

export const QUESTIONS: readonly (readonly Question[])[] = [
  [
    { text: '¿Qué servicio ofrece servidores virtuales que puedes configurar?', answers: ['Amazon EC2', 'Amazon S3', 'AWS IAM', 'Amazon CloudFront'], correct: 0, explanation: 'Amazon EC2 ofrece instancias virtuales con un sistema operativo y capacidad configurables.' },
    { text: '¿Con qué servicio ejecutas código en respuesta a eventos sin administrar servidores?', answers: ['Amazon RDS', 'AWS Lambda', 'Amazon EC2', 'Amazon Route 53'], correct: 1, explanation: 'AWS Lambda ejecuta funciones cuando recibe eventos y se encarga de la infraestructura.' },
    { text: '¿Qué servicio ejecuta contenedores en Amazon ECS sin gestionar las instancias?', answers: ['Amazon EBS', 'Amazon API Gateway', 'AWS Fargate', 'Amazon CloudFront'], correct: 2, explanation: 'AWS Fargate aporta capacidad de cómputo administrada para contenedores en ECS.' },
    { text: '¿Qué recurso seleccionas en EC2 para definir el sistema operativo y el software inicial?', answers: ['Un bucket', 'Una política IAM', 'Una distribución', 'Una Amazon Machine Image'], correct: 3, explanation: 'Una Amazon Machine Image (AMI) contiene la imagen con la que arranca una instancia EC2.' },
    { text: '¿Qué servicio puede reaccionar a la carga de un archivo en S3 ejecutando una función?', answers: ['AWS Lambda', 'Amazon RDS', 'Amazon CloudFront', 'AWS IAM'], correct: 0, explanation: 'Los eventos de S3 pueden invocar AWS Lambda para procesar un objeto recién cargado.' },
  ],
  [
    { text: '¿Qué servicio usarías para guardar imágenes y copias como objetos en buckets?', answers: ['AWS Fargate', 'Amazon S3', 'AWS IAM', 'Amazon EC2'], correct: 1, explanation: 'Amazon S3 guarda objetos dentro de buckets y se accede a ellos por su clave.' },
    { text: '¿Qué base de datos administrada de clave-valor y documentos ofrece AWS?', answers: ['Amazon RDS', 'Amazon S3', 'Amazon DynamoDB', 'Amazon CloudFront'], correct: 2, explanation: 'Amazon DynamoDB es una base de datos NoSQL de clave-valor y documentos.' },
    { text: '¿Qué servicio administra una base de datos relacional PostgreSQL?', answers: ['Amazon API Gateway', 'AWS Lambda', 'Amazon DynamoDB', 'Amazon RDS'], correct: 3, explanation: 'Amazon RDS administra motores relacionales como PostgreSQL y MySQL.' },
    { text: '¿Qué función de S3 conserva copias de un objeto cuando lo sobrescribes?', answers: ['Versionado', 'Grupos de seguridad', 'Auto Scaling', 'Índices secundarios'], correct: 0, explanation: 'El versionado de S3 conserva distintas versiones de un objeto con la misma clave.' },
    { text: 'En DynamoDB, ¿qué clave determina la partición donde se almacena un elemento?', answers: ['La clave de ordenación', 'La clave de partición', 'Una clave de acceso IAM', 'El nombre de la tabla'], correct: 1, explanation: 'DynamoDB usa el valor de la clave de partición para distribuir los elementos.' },
  ],
  [
    { text: '¿Qué servicio publica rutas HTTP que se integran con funciones Lambda?', answers: ['Amazon Bedrock', 'Amazon EBS', 'Amazon API Gateway', 'Amazon S3 Glacier'], correct: 2, explanation: 'Amazon API Gateway expone rutas HTTP y puede enviar sus solicitudes a Lambda.' },
    { text: '¿Qué servicio entrega contenido con cachés cercanas a los usuarios?', answers: ['AWS IAM', 'Amazon RDS', 'AWS Fargate', 'Amazon CloudFront'], correct: 3, explanation: 'Amazon CloudFront distribuye contenido desde ubicaciones de borde.' },
    { text: '¿Dónde defines qué acciones puede realizar una función sobre una tabla?', answers: ['En una política de AWS IAM', 'En una AMI de EC2', 'En una caché de CloudFront', 'En una ruta de API Gateway'], correct: 0, explanation: 'Una política de IAM define las acciones y los recursos que un rol puede usar.' },
    { text: '¿Qué servicio ofrece acceso administrado a modelos fundacionales de IA generativa?', answers: ['Amazon Route 53', 'Amazon Bedrock', 'Amazon DynamoDB', 'Amazon CloudFront'], correct: 1, explanation: 'Amazon Bedrock permite usar modelos fundacionales mediante una API administrada.' },
    { text: '¿Qué principio de IAM concede solo los permisos necesarios para una tarea?', answers: ['Caché distribuida', 'Capacidad bajo demanda', 'Mínimo privilegio', 'Replicación'], correct: 2, explanation: 'El mínimo privilegio limita el acceso a las acciones y recursos que la tarea requiere.' },
  ],
];

export function gateQuestion(level: number, gate: number, attempt: number): Question {
  const questions = QUESTIONS[level];
  if (attempt === 0) return questions[gate];
  const review = questions.slice(level === 2 ? 4 : 3);
  return review[(gate + attempt - 1) % review.length];
}
