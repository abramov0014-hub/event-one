function estimate(v,n){
  if(v.menu_rub===null || v.rent_rub===null) return null;
  const menu=v.menu_rub*n, rent=v.rent_rub, deposit=v.deposit_rub;
  const base=deposit===null?menu+rent:Math.max(menu,deposit)+rent;
  let service=null;
  if(v.service_pct!==null && (v.service_base==="menu"||v.service_base==="subtotal"))service=Math.round((v.service_base==="menu"?menu:base)*v.service_pct/100);
  return {menu,rent,deposit,service,total:base+(service??0),conditional:deposit!==null||service===null};
}
function suitable(v,n){return n>=1 && n<=v.max_guests && (v.min_guests===null||n>=v.min_guests)}
function totals(n,selected,services){const venue=selected?estimate(selected,n):null;const cost=venue?venue.total:n*5000;return {venue,cost,total:cost+services.reduce((a,s)=>a+s.amount,0)}}
