import { Fragment } from "react";
import { MapContainer, TileLayer, CircleMarker, Circle, Polyline, Popup, ZoomControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const SEVERITY_COLOR = {
  critical: "#F04452",
  high: "#F5A623",
  moderate: "#4389FF",
  low: "#22C58B",
};

export default function EmergencyMap({ disasters = [], suppliers = [], vehicles = [], orders = [], roads = [], layers, onSelect }) {
  const show = (key) => layers?.[key] !== false;

  const routeLines = orders
    .filter((order) => ["assigned", "in_transit", "delayed"].includes(order.status) && order.lat && order.lng)
    .map((order) => {
      const supplier = suppliers.find((item) => item.id === order.supplier_id);
      if (!supplier?.lat || !supplier?.lng) return null;
      return { order, supplier };
    })
    .filter(Boolean);

  return (
    <MapContainer
      center={[12.9716, 77.5946]}
      zoom={11}
      zoomControl={false}
      scrollWheelZoom
      className="h-full w-full"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <ZoomControl position="bottomright" />

      {show("disasters") &&
        disasters.map((disaster) => {
          if (!disaster.lat || !disaster.lng) return null;
          const color = SEVERITY_COLOR[disaster.severity] || "#4389FF";
          return (
            <Fragment key={disaster.id}>
              <Circle
                center={[disaster.lat, disaster.lng]}
                radius={(disaster.area_radius_km || 1) * 1000}
                pathOptions={{ color, weight: 1, fillColor: color, fillOpacity: 0.09, dashArray: "4 6" }}
              />
              <CircleMarker
                center={[disaster.lat, disaster.lng]}
                radius={9}
                pathOptions={{ color: "#080D18", weight: 2, fillColor: color, fillOpacity: 1 }}
                eventHandlers={{ click: () => onSelect?.({ kind: "disaster", data: disaster }) }}
              >
                <Popup>
                  <strong>{disaster.name}</strong>
                  <br />
                  {disaster.severity} · {disaster.status}
                  <br />
                  Affected: {Number(disaster.affected_population || 0).toLocaleString("en-IN")}
                </Popup>
              </CircleMarker>
            </Fragment>
          );
        })}

      {show("suppliers") &&
        suppliers.map((supplier) =>
          supplier.lat && supplier.lng ? (
            <CircleMarker
              key={supplier.id}
              center={[supplier.lat, supplier.lng]}
              radius={7}
              pathOptions={{ color: "#0b1220", weight: 2, fillColor: "#4389FF", fillOpacity: 1 }}
              eventHandlers={{ click: () => onSelect?.({ kind: "supplier", data: supplier }) }}
            >
              <Popup>
                <strong>{supplier.name}</strong>
                <br />
                {supplier.category} · lead {supplier.lead_time_hours}h
              </Popup>
            </CircleMarker>
          ) : null
        )}

      {show("vehicles") &&
        vehicles.map((vehicle) =>
          vehicle.lat && vehicle.lng ? (
            <CircleMarker
              key={vehicle.id}
              center={[vehicle.lat, vehicle.lng]}
              radius={5}
              pathOptions={{
                color: "#04121b",
                weight: 1.5,
                fillColor: vehicle.status === "available" ? "#22C58B" : vehicle.status === "en_route" ? "#28C5E8" : "#64748B",
                fillOpacity: 1,
              }}
              eventHandlers={{ click: () => onSelect?.({ kind: "vehicle", data: vehicle }) }}
            >
              <Popup>
                <strong>{vehicle.registration}</strong>
                <br />
                {vehicle.type} · {vehicle.status.replace("_", " ")}
              </Popup>
            </CircleMarker>
          ) : null
        )}

      {show("orders") &&
        orders.map((order) =>
          order.lat && order.lng ? (
            <CircleMarker
              key={order.id}
              center={[order.lat, order.lng]}
              radius={6}
              pathOptions={{ color: "#0b1220", weight: 1.5, fillColor: "#F5A623", fillOpacity: 0.95 }}
              eventHandlers={{ click: () => onSelect?.({ kind: "order", data: order }) }}
            >
              <Popup>
                <strong>{order.order_code}</strong>
                <br />
                {order.destination}
                <br />
                {order.status.replace("_", " ")} · {order.priority}
              </Popup>
            </CircleMarker>
          ) : null
        )}

      {show("roads") &&
        roads
          .filter((road) => road.status === "blocked")
          .map((road) =>
            road.lat && road.lng ? (
              <CircleMarker
                key={road.id}
                center={[road.lat, road.lng]}
                radius={7}
                pathOptions={{ color: "#F04452", weight: 2, fillColor: "#F04452", fillOpacity: 0.35, dashArray: "3 3" }}
                eventHandlers={{ click: () => onSelect?.({ kind: "road", data: road }) }}
              >
                <Popup>
                  <strong>{road.road_name}</strong>
                  <br />
                  Blocked · {road.reason}
                </Popup>
              </CircleMarker>
            ) : null
          )}

      {show("routes") &&
        routeLines.map(({ order, supplier }) => (
          <Polyline
            key={`route-${order.id}`}
            positions={[
              [supplier.lat, supplier.lng],
              [order.lat, order.lng],
            ]}
            pathOptions={{
              color: order.status === "delayed" ? "#F04452" : "#28C5E8",
              weight: 2,
              opacity: 0.7,
              dashArray: "6 8",
            }}
          />
        ))}
    </MapContainer>
  );
}