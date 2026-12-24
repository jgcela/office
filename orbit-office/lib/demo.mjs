// Empresa inventada para el acceso de demostración. No uses aquí nombres ni datos reales.
// Las dos versiones deben tener los mismos agentes y tareas, en el mismo orden.
import {agent,colors,now,uid} from './model.mjs';
const content={
 en:{space:'Café Alameda office',team:[
  ['Vera','Social media',2,'Prepares the posting calendar for the three cafés. For each piece, delivers the format, the copy and a description of the image.',['Friendly tone, no emojis in headlines.','The product photo comes first: the copy goes below it.']],
  ['Tomás','Customer service',5,'Writes replies to reviews and inquiries. Acknowledges the problem, explains what will be done and never promises compensation without approval.',['Complaints about allergens always go to a person.']],
  ['Olivia','Menu and product sheets',1,'Writes the menu entries: short description, ingredients and allergens. Marks anything still to be confirmed.',['The menu changes on the first Monday of each month.']],
  ['Hugo','Orders and suppliers',3,'Compares quotes and prepares the weekly order. Points out price rises and alternatives.',['The coffee order closes on Wednesdays.']],
  ['Irene','Website and bookings',4,'Maintains the website and the opening hours. Lists what is out of date and proposes the exact change.',[]],
  ['Samuel','Quality control',7,'Checks dates, prices, allergens and spelling before publishing. Ends with a verdict: ready, ready with changes or not ready.',['An unconfirmed allergen blocks publication.']]
 ],tasks:[
  ['Vera','Instagram plan for the winter menu','Six pieces for two weeks, with format, copy and proposed date.','Alta'],
  ['Hugo','Compare three coffee quotes','Price per kilo, delivery time and minimum order. Recommend one and explain why.','Media'],
  ['Irene','Update the Christmas opening hours','Check all three cafés and prepare the text for the website.','Media'],
  ['Olivia','Product sheet for the pumpkin tart','Two-sentence description, ingredients and allergens.','Alta',{status:'review',result:'Sample delivery\n\nRoast pumpkin tart with a cookie and cinnamon base. Served warm.\n\nIngredients: pumpkin, egg, cream, sugar, wheat flour, butter, cinnamon.\nAllergens: gluten, egg, dairy.\n\n[CONFIRM: traces of nuts]'}],
  ['Tomás','Reply to the review about Sunday’s wait','Brief apology and a concrete proposal, without offering discounts.','Media',{status:'done',result:'Sample delivery\n\nThank you for telling us. On Sunday we were one person short at the counter and the wait was longer than we want it to be. From this week there is extra staff from 10:00 to 13:00.',review:'Samuel: Sample delivery. Ready. It promises no compensation and the hours match the schedule.'}]
 ]},
 es:{space:'Oficina de Café Alameda',team:[
  ['Vera','Redes sociales',2,'Prepara el calendario de publicaciones de las tres cafeterías. Para cada pieza entrega formato, texto y descripción de la imagen.',['Tono cercano, sin emojis en los titulares.','La foto del producto manda: el texto va debajo.']],
  ['Tomás','Atención al cliente',5,'Redacta respuestas a reseñas y consultas. Reconoce el problema, explica qué se hará y no promete compensaciones sin aprobación.',['Las quejas sobre alérgenos se escalan siempre a una persona.']],
  ['Olivia','Carta y fichas de producto',1,'Escribe las fichas de la carta: descripción breve, ingredientes y alérgenos. Marca lo que falte por confirmar.',['La carta cambia el primer lunes de cada mes.']],
  ['Hugo','Pedidos y proveedores',3,'Compara presupuestos y prepara el pedido semanal. Señala subidas de precio y alternativas.',['El pedido de café se cierra los miércoles.']],
  ['Irene','Web y reservas',4,'Mantiene la web y los horarios. Lista lo que está desactualizado y propone el cambio exacto.',[]],
  ['Samuel','Control de calidad',7,'Revisa fechas, precios, alérgenos y ortografía antes de publicar. Termina con un veredicto: apto, apto con cambios o no apto.',['Un alérgeno sin confirmar bloquea la publicación.']]
 ],tasks:[
  ['Vera','Plan de Instagram para la carta de invierno','Seis piezas para dos semanas, con formato, texto y fecha propuesta.','Alta'],
  ['Hugo','Comparar tres presupuestos de café','Precio por kilo, plazo de entrega y pedido mínimo. Recomienda uno y explica por qué.','Media'],
  ['Irene','Actualizar los horarios de Navidad','Revisa las tres cafeterías y prepara el texto para la web.','Media'],
  ['Olivia','Ficha de la tarta de calabaza','Descripción de dos frases, ingredientes y alérgenos.','Alta',{status:'review',result:'Entrega de ejemplo\n\nTarta de calabaza asada con base de galleta y canela. Se sirve templada.\n\nIngredientes: calabaza, huevo, nata, azúcar, harina de trigo, mantequilla, canela.\nAlérgenos: gluten, huevo, lácteos.\n\n[CONFIRMAR: trazas de frutos secos]'}],
  ['Tomás','Responder a la reseña sobre la espera del domingo','Disculpa breve y propuesta concreta, sin ofrecer descuentos.','Media',{status:'done',result:'Entrega de ejemplo\n\nGracias por contarlo. El domingo faltó una persona en barra y la espera fue más larga de lo que queremos. Desde esta semana hay refuerzo de 10:00 a 13:00.',review:'Samuel: Entrega de ejemplo. Apto. No promete compensación y el horario coincide con el cuadrante.'}]
 ]}
};
export function demoOffice(lang){
 const {space,team,tasks}=content[lang];
 const agents=team.map(([name,role,color,prompt,memory])=>({...agent(name,role,colors[color],prompt),memory:[...memory]}));
 return {version:4,companies:[{id:uid(),name:'Café Alameda',space,agents,activity:[],tasks:tasks.map(([who,title,description,priority,rest])=>({id:uid(),title,description,agentId:agents.find(a=>a.name===who).id,status:'todo',priority,created:now(),result:'',review:'',...rest}))}]};
}
