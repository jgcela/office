// Empresa inventada para el acceso de demostración. No uses aquí nombres ni datos reales.
import {agent,colors,now,uid} from './model.mjs';
const team=[
 ['Vera','Redes sociales',2,'Prepara el calendario de publicaciones de las tres cafeterías. Para cada pieza entrega formato, texto y descripción de la imagen.',['Tono cercano, sin emojis en los titulares.','La foto del producto manda: el texto va debajo.']],
 ['Tomás','Atención al cliente',5,'Redacta respuestas a reseñas y consultas. Reconoce el problema, explica qué se hará y no promete compensaciones sin aprobación.',['Las quejas sobre alérgenos se escalan siempre a una persona.']],
 ['Olivia','Carta y fichas de producto',1,'Escribe las fichas de la carta: descripción breve, ingredientes y alérgenos. Marca lo que falte por confirmar.',['La carta cambia el primer lunes de cada mes.']],
 ['Hugo','Pedidos y proveedores',3,'Compara presupuestos y prepara el pedido semanal. Señala subidas de precio y alternativas.',['El pedido de café se cierra los miércoles.']],
 ['Irene','Web y reservas',4,'Mantiene la web y los horarios. Lista lo que está desactualizado y propone el cambio exacto.',[]],
 ['Samuel','Control de calidad',7,'Revisa fechas, precios, alérgenos y ortografía antes de publicar. Termina con un veredicto: apto, apto con cambios o no apto.',['Un alérgeno sin confirmar bloquea la publicación.']]
];
export function demoOffice(){
 const agents=team.map(([name,role,color,prompt,memory])=>({...agent(name,role,colors[color],prompt),memory:[...memory]}));
 const task=(who,title,description,priority,rest={})=>({id:uid(),title,description,agentId:agents.find(a=>a.name===who).id,status:'todo',priority,created:now(),result:'',review:'',...rest});
 const tasks=[
  task('Vera','Plan de Instagram para la carta de invierno','Seis piezas para dos semanas, con formato, texto y fecha propuesta.','Alta'),
  task('Hugo','Comparar tres presupuestos de café','Precio por kilo, plazo de entrega y pedido mínimo. Recomienda uno y explica por qué.','Media'),
  task('Irene','Actualizar los horarios de Navidad','Revisa las tres cafeterías y prepara el texto para la web.','Media'),
  task('Olivia','Ficha de la tarta de calabaza','Descripción de dos frases, ingredientes y alérgenos.','Alta',{status:'review',result:'Entrega de ejemplo\n\nTarta de calabaza asada con base de galleta y canela. Se sirve templada.\n\nIngredientes: calabaza, huevo, nata, azúcar, harina de trigo, mantequilla, canela.\nAlérgenos: gluten, huevo, lácteos.\n\n[CONFIRMAR: trazas de frutos secos]'}),
  task('Tomás','Responder a la reseña sobre la espera del domingo','Disculpa breve y propuesta concreta, sin ofrecer descuentos.','Media',{status:'done',result:'Entrega de ejemplo\n\nGracias por contarlo. El domingo faltó una persona en barra y la espera fue más larga de lo que queremos. Desde esta semana hay refuerzo de 10:00 a 13:00.',review:'Samuel: Entrega de ejemplo. Apto. No promete compensación y el horario coincide con el cuadrante.'})
 ];
 return {version:4,companies:[{id:uid(),name:'Café Alameda',space:'Oficina de Café Alameda',agents,tasks,activity:[]}]};
}
