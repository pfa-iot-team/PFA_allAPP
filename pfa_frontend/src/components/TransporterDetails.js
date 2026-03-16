import React from "react";
import "../templates/Transporters.css";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";

import {
Line
} from "react-chartjs-2";

import {
Chart as ChartJS,
LineElement,
CategoryScale,
LinearScale,
PointElement
} from "chart.js";

ChartJS.register(
LineElement,
CategoryScale,
LinearScale,
PointElement
);

const TransporterDetails = ({ transporter, goBack }) => {

const position = [48.8566, 2.3522];

const tempData = {
labels:["00:02","00:03","00:04","00:05","00:06","00:07"],
datasets:[
{
label:"Température °C",
data:[5,6,5.5,6.2,5.8,6],
borderColor:"red"
}
]
};

const humidityData = {
labels:["00:02","00:03","00:04","00:05","00:06","00:07"],
datasets:[
{
label:"Humidité %",
data:[45,50,52,55,53,52],
borderColor:"blue"
}
]
};

const lightData = {
labels:["00:02","00:03","00:04","00:05","00:06","00:07"],
datasets:[
{
label:"Lumière lux",
data:[90,100,110,105,108,104],
borderColor:"green"
}
]
};

return (

<div>

<button onClick={goBack}>← Retour</button>

<h2>{transporter.name}</h2>

<p>{transporter.vehicle}</p>

<h3>Position en temps réel</h3>

<MapContainer
center={position}
zoom={6}
style={{height:"300px", width:"100%", marginBottom:"20px"}}
>

<TileLayer
url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
/>

<Marker position={position}>
<Popup>
Position actuelle du transporteur
</Popup>
</Marker>

</MapContainer>

<h3>Température en temps réel</h3>

<Line data={tempData} />

<h3>Humidité en temps réel</h3>

<Line data={humidityData} />

<h3>Luminosité en temps réel</h3>

<Line data={lightData} />

</div>

);

};

export default TransporterDetails;