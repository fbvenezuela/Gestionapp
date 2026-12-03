// The frase clave's words (decision 4 of 03/12/2026): 2,048 common Spanish words, so four of them carry 44 bits. Common
// words a person can read aloud and write by hand: no accents (a phrase is compared without them anyway,
// src/lib/participation/phrase.ts), three to ten letters, none repeated. Plain data; only the server picks from it.

export const PHRASE_WORDS: readonly string[] = `
abanico abedul abeja abeto abierto abismo abono abrazo abrigo abril abrir abuela abuelo acabar acacia aceite
aceituna acelga aceptar acequia acera acero achiote acordeon acostar actor actuar acuario adarga adivinar adivino
admirar adobe adornar adorno aduana aeropuerto afiche afinar afluente agarrar agave agenda agitar agosto agregar
agua aguacate aguacero agudo aguila aguinaldo aguja ahijado ahorrar ajedrez ajo ajonjoli ajuar ala alacena alado
alambre alameda alba albahaca albergue albor alcachofa alcalde alcancia alcanzar alcatraz aldaba aldea aldeano
alegrar alegre alegria alero aleta alfalfa alfarero alfiler alfombra alforja algarrobo algodon algodonal aliento
alimentar aliviar aljibe alma almacen almanaque almena almendra almendro almohada almorzar alondra alpaca alpargata
alpinista alquilar alquiler altar altiplano alto altozano altura alubia alumbrado alumno alzar amable amanecer
amapola amar amarillo amarrar amarre ambar ameba amiga amigo amplio ampolla amuleto anaquel ancestro ancho ancla
andamio andar anden anfibio anfora anguila angulo anillo animal animar anis año anochecer anotar antena anteojos
antifaz antiguo antilope antorcha anunciar anzuelo apagar aparejo apero apertura apetito apio aplaudir apodo apoyar
aprender aprendiz apretar apuntar arado arana arandela arbitro arbol arbolito arbusto archivo arcilla arco ardilla
arena arenal arepa arete arista armadura armario armazon armonia arnes aroma arpa arpista arpon arquero arrayan
arrebol arrecife arreglar arriero arroba arrojar arroyo arroz arte artesano asador asar ascender ascensor ascua
aserrin asiento asistir asombro astilla atajo atalaya atar atardecer atender atleta atole atrapar atril atun aula
aullido aurora autobus avanzar avellana avellano avena avenida aventura avestruz avion avisar avispa ayuda ayudar
azada azafran azotea azucar azucena azul azulejo babosa bacalao badajo bagazo bahareque bahia bailar baile bajada
bajar bajel balanza balcon balde balido ballena balneario balon balsa bambalina bambu banano banco banda bandeja
bandera bañera banjo banqueta banquete baquiano barandal barba barbacoa barbero barcaza barco bardo barniz barquero
barquilla barranco barrer barrera barriga barril barrilete barro base bastidor bastion baston basura bata batata
batea batido batir batuta baul baya bazar bebe bebedero beber bebida becerro bejuco belleza bellota berenjena berro
besar beso betun bicicleta bigote billete bisagra bisonte bizcocho blanco blando blason bloque blusa boca bocadillo
bocina boda bodega bodegon bodeguero bohio boina bolero bolsa bolso bombero bombilla bombillo bombo bonanza bonete
bonito boqueron bordar borde borla borrador borrar borrasca borrego bosque bosquejo bota botalon botella botica
botijo botin boton boveda bramido brasa brazalete brazo brecha breña breve brezo brida brillar brillo brincar
brindis brisa brocado brocha broche bromelia bronce brote brujo brujula bruma buceo bucle bueno buey bufalo bufanda
buganvilla buho bujia bullicio bulto buñuelo burbuja burladero burrito burro buscar butaca buzo cabalgata caballo
cabaña cabello caber cabestro cabeza cable cabra cabriola cacao cacerola cachorro cachucha cactus cadena cadencia
cadete caer cafe cafetal cafetera caimito caja cajeta cajon calabaza calabozo calamar calandria calcetin caldero
caldo calendario calentar calesa caleta caliche caliente caliza callado callar calle callejon calma calmar calor
calvo calzada calzado cama camaleon camaron camarote cambiar cambur camelia camello camilla caminar camino camion
camisa camote campana campanario campesino campiña campo caña canal canalete canario canasta cancha cancion candado
candela candelabro candil canela cangrejo canguro canoa canoero cansado cantante cantar cantaro cantera cantinero
canto caoba capa capilla capitan capitel caporal capota capulin capullo cara carabela caracol caramelo caravana
carbon carbonero carbonilla cardo cardumen carey cargador cargar carne carpa carpeta carpintero carreta carriel
carrizo carro carrusel carta cartero cartulina casa casabe cascada casco casero caseta casona castaño castañuela
castillo catalejo cataplasma catorce catre cauce caudal caudillo caverna cayado cazar cazuela cebada cebolla
cebollin cebra cedazo cedro ceiba ceja celebrar celeste cemento cena cenar cencerro centavo centella centeno
cepillar cepillo cercano cerdo cereal cereza cerezo cerrar cerro cerrojo cervatillo cesped cesta chaleco chalupa
chamarra chamizo champu chapa chaparro chaqueta charango charco charlar chicha chicharra chico chimenea chinchilla
chinchorro chirimoya chispa chiste chivato chivo chocar chocolate chorro choza chupeta ciclon cielo cien ciervo
cigarra cigueña cimarron cimbra cimiento cincel cinco cincuenta cine cinta cinturon circo cirio ciruela cisne
cisterna citara ciudad clarin clarinete claro claustro clavel clavo cliente clima coba cobertor cobija cobre cocina
cocinar coco cocotero codo codorniz cofre coger cogollo cogote cohete cojin colador colcha colegio colgar colibri
coliflor colina collar colmado colmena colmillo colocar color colorear columna comadre comarca comedor comenzar
comer cometa comino comodo compadre compas comprar concha conchero concierto condor conejo conga congrio conserje
contar contento contestar copa copete copiar copla coral corazon corbata corcel corcho cordel cordero corneta coro
corona corral corredor correr cortar corteza cortijo cortina corto coscorron cosecha coser costa costal costilla
costura cotorra cotufa coyote crear crecer creer crema cremallera crespon criar criollo crisol cristal cruce crudo
cruzar cuaderno cuadrilla cuadro cuajada cuarenta cuartel cuarto cuatro cubeta cubierta cubrir cuchara cuchillo
cucurucho cuello cuenco cuento cuerda cuerno cuero cuesta cueva cuidar cultivo cumbia cumbre cumbrera cumpleaños
cumplir cuna cuñado cupula curar curioso curva custodio dado dalia dalmata dama danta danza dar datil decena
decidir decir decorar dedo dejar delantal delfin delgado delicia deporte derecho derrotero descansar desfile
desierto despacho despensa despierto destello destino dia diablillo diadema diamante diario dibujar diente diez
diligencia dintel diploma dique dirigir disco disfraz disfrutar doblar doce doctor domingo domino dorada dorado
dormilon dormir dos dragon ducha duende dulce dulzura duna durar durazno duro ebano echar eco edificio eje elefante
elegante elegir elote embudo empanada empedrado empezar empujar enano encaje encender encino encomienda encontrar
enero enjambre enorme enredadera ensalada enseñar ensueño entender entero entrada entrar entrecejo envase enviar
equipo erizo escalar escalera escalon escama escarabajo escarcha escenario escoba escoger esconder escondite
escribir escuchar escudo escuela escultor esfera esmalte esmeralda espada espejismo espejo esperar espiga espiral
esponja espuela esquina establo estameña estandarte estanque estatua estela estero estrado estrecho estrella
estribo estrofa estudiar estufa etapa euforia exacto explicar fabrica fabricar fachada facil faena faja fajina
falda familia fanega faro farol farola feliz festejar fiambre fideo fieltro fiesta figura fila fino firmar firme
flaco flamenco flauta flecha fleco flor flotar foca fogata fogon fogonero follaje fondo formar forraje fortaleza
fragancia fragata fragua frailejon franela franja frazada freir fresa fresco frescura fresno frijol frio frontera
fruta frutal fuego fuelle fuente fuerte fulgor furgon gabinete gacela gaita galan galeon galera galleta gallina
gallo galopa galpon gamuza ganar gancho ganso garabato garaje garbanzo gardenia garfio garita garrafa garrote garza
gasa gastar gato gaucho gavilan gavilla gaviota gema gemelo gentio geranio gesto gigante girar girasol girola
gitano glaciar gladiolo globo golondrina golosina goma gong gordo gorra gorrion gota grabado grama granadilla
granate grande granero granizo granja grano greda grifo grillo gritar grua grueso grulla gruta guacal guacamaya
guadua guaje guanabana guante guapo guarapo guardar guardia guardian guarida guayaba guayabo guiar guijarro guinda
guirnalda guisante guiso guitarra gusano gustar hablar hacer hacha hachuela hacienda hada halcon hallar hallazgo
hamaca hangar harina harpillera hebilla hebra helado helar helechal helecho helice heno herbazal heredad hermana
hermano hermoso herradura herrero hervir hidalgo hiedra hierba hierro higado higo hijo hilandera hilera hilo hipico
hocico hogar hoguera hoja hojaldre hojarasca hojuela holgura hombro hondonada hongo honrado hora horario horizonte
hormiga hormiguero hornear hornero hornilla horno hortaliza hortensia hostal hotel huacal huella huerta huerto
hueso huevo huir humedal humilde humo huracan huso icono idioma iglesia iguana ilusion imagen imaginar iman
imprenta incendio incienso indice ingenio inmenso insignia invento invierno invitar isla isleta jabali jabon jacal
jacinto jade jaguar jalea jamon jarabe jarana jardin jardinero jareta jarra jarron jaula jazmin jicara jilguero
jinete jirafa jojoto jornada jornal joven joya jubilo juego jueves jugar juglar jugo juguete julio junco junio
juntar jurar justo laberinto labio labrador lacayo lacito ladera ladino ladrillo lagartija lagarto lago laguna
lamina lampara lamparita lana langosta lanza lanzadera lanzar lapa lapicero lapiz largo lastre latido latigo laton
laud laurel lavadero lavar lazo lebrel leccion leche lechon lechuga lechuza leer legado legumbre lejania lejano
leña leñador lenteja lentejuela lento leon letra levantar libreta libro liebre lienzo ligero lija lima limon
limpiar limpio lindo lino linterna lirio liso listo liston litoral llama llamar llanero llanto llanura llave llegar
llenar lleno llevar llorar llover lluvia lluvioso lobato lobo loco lodo lograr loma lombriz lomo lonja loro loseta
lucerna lucero luchar luna lunar lunes lupa macana maceta madeja madera madrina madroño maduro maestro magnolia
maiz majada majuelo malabar malanga malecon maleta malla malva mamey mampara mañana manantial manati mancera mandar
mandarina manejar manglar mango manguera mani maniqui manivela manojo manso manta mantel manzana manzanilla mapa
mar maraca maraton marcar marco marea marfil marimba marinera marinero mariposa mariscal marmol marquesina martes
martillo marzo masa mascara mascota mastil matica matiz matorral mayo mayoral mazapan mazorca meandro mecate
mecedora mechero medalla medallon medir mejilla mejillon mejorar melena melocoton melon membrillo menestra mensaje
menta mercado merengue mermelada mes mesa meseta mestizo metate metro mezclar miel mijo mil milpa mimbre mimo
mineral minuet minuto mirador mirar mirlo mitad mocasin mochila mochuelo mojado molde molinero molino mollejon
monarca moneda monedero mono montaña montar montura mora morada morder morena moreno morral mortero mosaico mosca
mostaza mostrador mostrar motor mover mozo mudanza mueble muelle muestra mula mulato muleta muñeca muralla
murcielago museo musgo nacar nacer nadar naipe ñame ñandu naranja nariz naufragio navaja navegar navidad neblina
neblinoso necesitar nectar negro nenufar nevar nevera nido niebla nieve niña niño nispero noche nodriza nogal nopal
noria norteño nostalgia notar novela noventa novicio nube nudo nueve nuevo nuez oasis obelisco obrero obsequio
observar ocarina ocaso oceano ocelote ochenta ocho octubre ocupar oficio ofrecer oir ojal ojiva ola oler olivar
olivo olla olor olvidar ombligo once onda ondina opalo ordenar oregano oreja orfebre organillo organizar orilla
ornato orquidea ortiga oruga oscuro oso ostra otero otoño oveja padrino pagar paisaje paja pajaro pala palco paleta
palillo palmera palmito paloma pampa pan panadero panal pandereta panela pantalon pantano pañuelo papagayo papaya
papel papelon paraguas parcela parchita pared parque parrilla partitura pasaje pasarela pasear pasillo pastel
pastizal pasto patilla patineta patio pato pavo payaso pecera pedal pedazo pedernal pedir pegar peinar peine
pelicano pelota pendiente pensar pepino pequeño pera peral percha perder perdiz peregrino pergamino perico
periodico perla perro pesado pesar pescado pescador pescar pesebre pestaña petalo pez piano picaflor pichon pie
piedra pijama pilon pimenton pimienta piña pinar pincel pinguino pino pintar pintor pinza piragua pisar piso
pitahaya pitillo pizarra planchar planeta plano planta plantar plata platano plato playa plaza plomo pluma plumero
pobre poder polea poleo polvo pomelo poncho poner poni porcelana porron portal postal postre potaje potrero potro
pozo pradera prado preguntar preparar presa primavera primo prisma probar profundo prometer pronto puente puerta
puerto pulpo pulsera puñado pupitre quebracho quebrada quedar quemar quena querer quesillo queso quetzal quieto
quince quinta quinua quiosco rabano racimo radio raiz rama rana ranchito rapido raro rasgo rastrillo raton rayo
recado recibir recoger recordar recreo red redondo refran regalar regalo regar reina reir rejilla relieve reloj
remar remo remolacha remolino reno repetir repisa reposo requeson respirar responder retama retrato reunir revisar
rey rezar rico rincon rio robalo roble roca rocio rocola rodaja rodar rodeo rodilla rojo romero romper ropero rosa
rosado rosal rubi rueda ruiseñor rumbo sabado sabana saber sabio sabor sacar saco sal salero salmon salon salsa
saltar saludar saman sandalia sandia sano sapo sardina sarten sauce saxofon sazon secador secar seco seguir seguro
seis sello selva semaforo semana sembrar semilla sencillo senda sendero sentar sentir separar sereno serio
serpiente serrucho servir sesenta seta setenta siete siglo silbar silbato silla sinsonte sirena sobre sofa sol
soldado solido soltar sombra sombrero sonaja sonar sonido sopa sotano suave subir sucio sudadera suelo sueño sumar
surco tabla tacon tajada talco taller tallo tamal tamarindo tambor tapar tapara tapete tapiz tarde tarima tarjeta
tarro taza teatro techo teja tejado tejer telar telaraña telefono telescopio temblar templo tenaza tenedor
terciopelo terminar terraza terron tetera tia tibio tienda tierno tigre tijera tilo timbal timon tinaja tinta tio
tirar titere tiza toalla tobillo tocador tocar toldo tomar tomate tomillo tonel topo torbellino torno toro toronja
torre tortilla tortuga tostada totuma trabajar traer tragar tranquilo trapiche trapo trebol treinta tren trepar
tres triangulo trigo trineo tripode triste trompeta trompo tronco trucha trueno tucan tucusito tuerca tulipan tunel
turpial turron unico uniforme uno usar util uva vaca vacio vagon vaina vajilla valiente valija valle vapor vaso
vecino veinte vela velero velorio veloz venado vendaval vender venir ventana ventilador ver veranillo verano
verbena verde vereda verja vertiente vestido viajar vianda vicuña vidrio viejo viento viernes vigia vigilar vihuela
villancico vino violeta violin visera visitar vitral vivero vivir vivo volante volar volcan volver votar yegua
yerba yeso yuca yunque zabila zafiro zaguan zamuro zanahoria zapallo zapato zarza zorro zumo
`
  .trim()
  .split(/\s+/);
