// The words of the three mailboxes (spec of 03/12/2026, «The mailboxes» and decisions 1, 5, 8 and 13), exactly as they
// were written: the forms, the receipt, the consult page and the server say them from here, and the tests read them
// from here. «Usted» everywhere. Pure.

// --- Buzón de ayudas -------------------------------------------------------------------------------------------------
export const AYUDAS_LEAD = 'Pida una ayuda al despacho del gobernador. No necesita registrarse.';
export const AYUDAS_STEPS = ['¿Qué necesita?', 'Detalle y lugar', 'Contacto y envío'] as const;
export const AYUDAS_FOR_WHOM_LABEL = '¿Para quién es?';
export const AYUDAS_FOR_WHOM = [
  { value: 'mi', label: 'Para mí' },
  { value: 'familia', label: 'Para alguien de mi familia' },
  { value: 'otra', label: 'Para otra persona' },
  { value: 'comunidad', label: 'Para mi comunidad' },
] as const;
export const AYUDAS_WHAT_LABEL = '¿Qué pide?';
export const AYUDAS_MORE_LABEL = 'Cuéntenos más';
export const AYUDAS_PHOTOS_NOTE = 'Los informes médicos solo los ve el área que atiende su solicitud y la coordinación.';
export const AYUDAS_SEND = 'Enviar';

// --- Reporte de vías -------------------------------------------------------------------------------------------------
export const VIAS_LEAD = 'Reporte un hueco, un derrumbe o una falla de la vía. No necesita registrarse.';
export const VIAS_STEPS = ['¿Dónde está?', '¿Qué pasa?', 'Contacto y envío'] as const;
export const VIAS_POINT_CONSENT = 'El punto se guarda con su reporte. En el mapa público solo cuenta por zona, nunca el punto ni sus datos.';
export const VIAS_LINE_LABEL = 'Describa en una línea';
export const VIAS_SEND = 'Enviar reporte';
export const VIAS_MAP_HELP = 'Con un dedo se mueve la página; con dos dedos se mueve el mapa. Toque el mapa para marcar el lugar.';
export const VIAS_USE_LOCATION = 'Usar mi ubicación';
export const VIAS_MARK_CENTER = 'Marcar el centro del mapa';

// --- Buzón de corrupción ---------------------------------------------------------------------------------------------
export const CORRUPCION_LEAD = 'Denuncie un hecho de corrupción. Es anónimo.';
export const CORRUPCION_BEFORE =
  'Antes de empezar: use sus datos móviles o una red de confianza, no la de su trabajo, y una ventana privada. Si comparte este teléfono, borre el historial al terminar.';
export const CORRUPCION_PROMISES = [
  'Sin cuenta, sin teléfono, sin correo y sin SMS. No le pedimos nada que diga quién es.',
  'Esta web no guarda su dirección de internet con la denuncia. La empresa que aloja la web y la red que usted usa pueden ver que alguien visitó esta página.',
  'A las fotos se les borran los datos ocultos antes de salir de su teléfono. Lo que se ve en una foto no se borra: tape caras, placas o datos.',
] as const;
export const CORRUPCION_FOLLOW = 'Con su código y su frase puede seguir el caso desde cualquier teléfono o computadora.';
export const CORRUPCION_START = 'Empezar';
export const CORRUPCION_STEPS = ['¿Qué pasó?', '¿Dónde y con qué pruebas?', 'Su frase y envío'] as const;
export const CORRUPCION_TEXT_LABEL = 'Cuéntenos lo que pasó';
export const CORRUPCION_NO_NAME = 'No escriba su propio nombre.';
export const CORRUPCION_WHEN_LABEL = '¿Cuándo pasó?';
export const CORRUPCION_WHEN = [
  { value: 'semana', label: 'En los últimos siete días' },
  { value: 'mes', label: 'En el último mes' },
  { value: 'meses', label: 'Hace entre uno y seis meses' },
  { value: 'antes', label: 'Hace más de seis meses' },
  { value: 'no-se', label: 'No lo sé' },
] as const;
export const CORRUPCION_CONTACT_CHECK = 'Quiero dejar un contacto';
export const CORRUPCION_CONTACT_NOTE = 'Se guarda cifrado. Solo lo ve el personal que atiende las denuncias.';
export const CORRUPCION_SEND = 'Enviar denuncia';
export const CORRUPCION_COPY_TEXT = 'Copiar lo que escribí';
export const CORRUPCION_PHOTOS_ONLY = 'Tómele fotos a las páginas y envíe las fotos.';

// --- Decision 8: the public demo never stores what a visitor writes in the corruption mailbox ---------------------------
export const DEMO_CORRUPTION_TEXT =
  '(Texto de prueba: en la versión de prueba no se guarda lo escrito en el Buzón de corrupción.)';
export const DEMO_CORRUPTION_CHECK = 'Entiendo que es una prueba pública y no voy a enviar una denuncia real.';

// --- Decision 13: the authorities -------------------------------------------------------------------------------------
export const AUTHORITIES_LEAD = 'Si hay riesgo para su vida o es un delito en curso, acuda también a las autoridades competentes:';
export const AUTHORITIES_PENDING = 'Los datos de las autoridades se publican cuando estén verificados.';

// --- The frase clave (decision 4) -------------------------------------------------------------------------------------
export const PHRASE_LABEL = 'Frase clave';
export const PHRASE_SUGGEST = 'Sugerir una frase';
export const PHRASE_ANOTHER = 'Otra frase';
export const PHRASE_HINT = 'Con su código y esta frase consultará su caso. Escríbala usted (cinco palabras o más) o toque «Sugerir una frase».';

// --- The receipt (decision 5) -----------------------------------------------------------------------------------------
export const RECEIPT_TITLE = 'Recibido';
export const RECEIPT_CODE_LABEL = 'Su código';
export const RECEIPT_PHRASE_LABEL = 'Su frase';
export const RECEIPT_SHOW = 'Mostrar';
export const RECEIPT_HIDE = 'Ocultar';
export const RECEIPT_COPY = 'Copiar el código';
export const RECEIPT_COPIED = 'Código copiado';
export const RECEIPT_PDF = 'Descargar comprobante (PDF)';
export const RECEIPT_DONE = 'Ya los anoté';
/** Decision 1: the sentence of the corruption receipt (and the paper's advice for every mailbox). */
export const RECEIPT_PAPER = 'Anote su código y su frase en un papel. No se los vamos a pedir por teléfono ni por WhatsApp.';
export const RECEIPT_WHERE = 'Para consultar su caso, entre en «Consultar mi solicitud» de esta web y escriba su código y su frase.';
/** The PDF's file name and title: nothing that says which mailbox, when or what (decision 5). */
export const RECEIPT_PDF_NAME = 'comprobante.pdf';
export const RECEIPT_PDF_TITLE = 'Comprobante';

// --- «Consultar mi solicitud» ---------------------------------------------------------------------------------------
export const CONSULT_CODE_LABEL = 'Código';
export const CONSULT_PHRASE_LABEL = 'Frase clave';
export const CONSULT_PHRASE_HINT = 'La frase que eligió al enviar. Si su código empieza con «AC-2026-», escriba la clave de su comprobante.';
export const CONSULT_ASKS = 'El personal le pregunta';
export const CONSULT_ADD = 'Agregar información o pruebas';

// --- The panel -----------------------------------------------------------------------------------------------------
/** The corruption case's standing line (spec «Panel»). */
export const COMPLAINT_STANDING_LINE = 'Nunca pida a la persona su nombre, cédula, teléfono ni dónde trabaja: pregunte por el hecho, no por la persona.';
