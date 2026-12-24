"use strict";
const $=id=>document.getElementById(id);
const rub=n=>Math.round(n).toLocaleString("ru-RU")+" ₽";
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const defs=[["Ведущий",65000,true],["Фотограф",45000,true],["Декор",70000,true],["Музыка / DJ",35000,false],["Видеограф",55000,false],["Координатор",30000,false]];
let selected=null, state=null;
$("services").innerHTML=defs.map(([name,price,on],i)=>'<div class="service"><label><input type="checkbox" id="service-'+i+'" '+(on?'checked':'')+'> '+name+'</label><input type="number" aria-label="Стоимость услуги '+name+'" id="price-'+i+'" min="0" max="10000000" step="1000" value="'+price+'"></div>').join("");
function number(id,min,max,defaultValue){const input=$(id);return input.value===""?defaultValue:Math.min(max,Math.max(min,Math.floor(Number(input.value)||0)))}
function stateFromInputs(){return {guests:number("guests",1,1000,1),budget:number("budget",0,100000000,0),type:$("type").value,city:$("city").value,date:$("date").value,services:defs.map(([name],i)=>({name,amount:number("price-"+i,0,10000000,0),on:$("service-"+i).checked})).filter(s=>s.on)}}
function candidates(s){return VENUES.filter(v=>suitable(v,s.guests)).map(v=>({v,calc:estimate(v,s.guests)})).filter(x=>x.calc&&($("includeUnknown").checked||!x.calc.conditional)).filter(x=>!$("within").checked||x.calc.total+s.services.reduce((a,y)=>a+y.amount,0)<=s.budget).sort((a,b)=>{switch($("sort").value){case "menu":return a.v.menu_rub-b.v.menu_rub||a.calc.total-b.calc.total;case "capacity":return a.v.max_guests-b.v.max_guests||a.calc.total-b.calc.total;default:return a.calc.total-b.calc.total}})}
function render(){
 state=stateFromInputs();
 const list=candidates(state);
 if(selected&&!suitable(selected,state.guests))selected=null;
 if(selected&&!list.some(x=>x.v.id===selected.id))selected=null;
 const t=totals(state.guests,selected,state.services);
 $("total").textContent=rub(t.total);
 const items=[[selected?"Банкет и аренда":"Банкет (сценарий 5 000 ₽/гость)",t.cost],...state.services.map(s=>[s.name,s.amount])];
 $("breakdown").innerHTML=items.map(([name,amount])=>'<div class="summary-row"><span>'+escapeHTML(name)+'</span><strong>'+rub(amount)+'</strong></div>').join("");
 const remain=state.budget-t.total;
 $("balance").classList.toggle("over",remain<0);
 $("balance").textContent=remain>=0?"Остаток бюджета: "+rub(remain):"Превышение бюджета: "+rub(-remain);
 $("meter-fill").style.width=Math.min(100,state.budget>0?t.total/state.budget*100:100)+"%";
 $("costnote").textContent=selected?(t.venue.conditional?"Условная нижняя оценка: подтвердите депозит и/или сервисный сбор.":"На основе открытого тарифа. Дата, сборы и доступность требуют уточнения."):"Площадка ещё не выбрана. Стоимость банкета рассчитана по условной ставке.";
 $("count").textContent="Подходит вариантов: "+list.length+" из "+VENUES.length+(state.date?" · дата учитывается в плане, доступность не проверяется":"");
 $("venue-list").innerHTML=list.length?list.map(({v,calc:c})=>{
 const active=selected?.id===v.id;
 let fees=c.service===null?"Не указан":rub(c.service);
 return '<article class="venue-card '+(active?'selected':'')+'"><span class="tag '+(c.conditional?'warn':'')+'">'+(c.conditional?'Условная оценка':'Открытый тариф')+'</span><h3>'+escapeHTML(v.hall)+'</h3><div class="capacity">Банкет: '+(v.min_guests===null?'до '+v.max_guests:v.min_guests+'–'+v.max_guests)+' гостей'+(v.min_guests===null?' · минимум не указан':'')+'</div><div class="venue-price">'+rub(c.total)+' <small>от / банкет</small></div><dl><dt>Меню / гость</dt><dd>'+rub(v.menu_rub)+'</dd><dt>Аренда</dt><dd>'+rub(v.rent_rub)+'</dd>'+(v.deposit_rub===null?'':'<dt>Мин. депозит (условно)</dt><dd>'+rub(v.deposit_rub)+'</dd>')+'<dt>Сервисный сбор</dt><dd>'+fees+'</dd><dt>С услугами из сметы</dt><dd>'+rub(c.total+state.services.reduce((a,s)=>a+s.amount,0))+'</dd></dl><details><summary>Условия и источники</summary><p>'+escapeHTML(v.conditions)+'</p>'+v.source_url.split(" | ").map(u=>'<a href="'+escapeHTML(u)+'" target="_blank" rel="noopener noreferrer">Открыть источник ↗</a>').join("")+'<p>Проверено '+v.checked_at+'</p></details><button type="button" class="button '+(active?'':'outline')+'" data-venue="'+v.id+'" aria-pressed="'+active+'">'+(active?'Выбрано — убрать':'Выбрать площадку')+'</button></article>'
 }).join(""):'<div class="empty"><strong>Нет подходящих вариантов</strong><p>Попробуйте изменить число гостей, бюджет или включить условные оценки. Выборка ограничена 11 залами.</p></div>';
 const plan=[["Формат",state.type],["Город",state.city],["Дата",state.date||"Не выбрана"],["Гости",state.guests],["Площадка",selected?.hall||"Не выбрана"],["Услуги",state.services.map(s=>s.name).join(", ")||"Не выбраны"],["Бюджет",rub(state.budget)],["Оценочная смета",rub(t.total)]];
 $("plan-details").innerHTML='<h3>Итоговый план</h3><div class="plan-details">'+plan.map(([k,v])=>'<div><span>'+escapeHTML(k)+'</span><strong>'+escapeHTML(v)+'</strong></div>').join("")+'</div>';
 return {plan,items,t};
}
document.querySelectorAll(".parameters input, .parameters select, .filters input, .filters select").forEach(el=>{
 el.addEventListener("input",render);el.addEventListener("change",()=>{if(el.type==="number"){el.value=number(el.id,Number(el.min),Number(el.max),Number(el.min))}render()})
});
$("venue-list").addEventListener("click",event=>{const btn=event.target.closest("[data-venue]");if(!btn)return;selected=selected?.id===btn.dataset.venue?null:VENUES.find(v=>v.id===btn.dataset.venue);render()});
$("download").addEventListener("click",()=>{const {plan,items}=render();const content="EVENT ONE — предварительный план\n\n"+plan.map(x=>x.join(": ")).join("\n")+"\n\nСмета:\n"+items.map(([k,v])=>k+": "+rub(v)).join("\n")+"\n\n"+$("costnote").textContent+"\nПрототип: не является бронированием.";const url=URL.createObjectURL(new Blob([content],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="EVENT_ONE_план.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$("request").addEventListener("submit",event=>{event.preventDefault();const {plan}=render();const record={name:$("client").value.trim(),contact:$("contact").value.trim(),plan,created:new Date().toISOString()};if(!record.name||!record.contact){$("request-status").textContent="Заполните имя и контакт.";return}try{localStorage.setItem("eventone-demo-request",JSON.stringify(record));$("request-status").textContent="Демонстрационная заявка сохранена в этом браузере. Ничего не отправлено."}catch(e){$("request-status").textContent="Браузер заблокировал локальное сохранение. Скачайте план вместо заявки."}});
render();
