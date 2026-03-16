import React, { useState } from "react";
import TransporterDetails from "D:/PFA/pfa-full-app/pfa_frontend/src/components/TransporterDetails.js";
import "../templates/Transporters.css";
const transporters = [
{
id:1,
name:"Jean Dupont",
vehicle:"Camion Réfrigéré - ABC-123",
route:"Paris → Lyon",
orders:5
},
{
id:2,
name:"Marie Martin",
vehicle:"Fourgon Médicalisé - XYZ-456",
route:"Marseille → Nice",
orders:3
},
{
id:3,
name:"Pierre Dubois",
vehicle:"Camion Réfrigéré - DEF-789",
route:"Toulouse → Bordeaux",
orders:7
},
{
id:4,
name:"Sophie Bernard",
vehicle:"Fourgon Isotherme - GHI-012",
route:"Lille → Paris",
orders:4
}
];

const TransportersPage = () => {

const [selected,setSelected] = useState(null);

if(selected){
return <TransporterDetails transporter={selected} goBack={()=>setSelected(null)} />
}

return (

<div>

<h2>Suivez vos transporteurs et leurs cargaisons pharmaceutiques</h2>

{transporters.map(t=>(
<div key={t.id} className="transporter-card">

<h3>{t.name}</h3>

<p>{t.vehicle}</p>

<p><b>En transport</b></p>

<p>{t.route}</p>

<p>{t.orders} commandes en cours</p>

<button onClick={()=>setSelected(t)}>
Voir les détails →
</button>

</div>
))}

</div>

);

};

export default TransportersPage;