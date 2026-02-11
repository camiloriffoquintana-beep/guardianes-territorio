import { MapContainer as LeafletMapContainer } from 'react-leaflet'
import L from 'leaflet'
import NodeMarker from '../../components/map/NodeMarker'
import styles from './NodeStylePlayground.module.css'

export default function NodeStylePlayground() {
  const zoomLevel = 15
  const bounds: L.LatLngBoundsExpression = [[0, 0], [1000, 1000]]

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Node style playground</h1>
        <p>Estados: 5 normales, 1 ghost y clusters (2, 5, 12).</p>
      </header>

      <div className={styles.mapFrame}>
        <LeafletMapContainer
          crs={L.CRS.Simple}
          bounds={bounds}
          maxBounds={bounds}
          zoom={0}
          center={[500, 500]}
          zoomControl={false}
          scrollWheelZoom={false}
          dragging={false}
          doubleClickZoom={false}
          className={styles.map}
        >
          <NodeMarker
            position={[240, 260]}
            categoryId="encuentro_ser_vivo"
            localId="node-encuentro"
            zoom={zoomLevel}
          />
          <NodeMarker
            position={[240, 440]}
            categoryId="cambio"
            localId="node-cambio"
            zoom={zoomLevel}
          />
          <NodeMarker
            position={[240, 620]}
            categoryId="practica_cuidado"
            localId="node-cuidado"
            zoom={zoomLevel}
          />
          <NodeMarker
            position={[240, 800]}
            categoryId="amenaza"
            localId="node-amenaza"
            zoom={zoomLevel}
          />
          <NodeMarker
            position={[470, 360]}
            categoryId="momento_especial"
            localId="node-momento"
            zoom={zoomLevel}
          />
          <NodeMarker
            position={[470, 640]}
            categoryId="amenaza"
            localId="node-ghost"
            zoom={zoomLevel}
            variant="ghost"
          />
          <NodeMarker
            position={[760, 260]}
            categoryId="encuentro_ser_vivo"
            localId="cluster-2"
            zoom={zoomLevel}
            variant="cluster"
            clusterCount={2}
            secondaryCategories={["cambio"]}
          />
          <NodeMarker
            position={[760, 520]}
            categoryId="cambio"
            localId="cluster-5"
            zoom={zoomLevel}
            variant="cluster"
            clusterCount={5}
            secondaryCategories={["amenaza", "practica_cuidado"]}
          />
          <NodeMarker
            position={[760, 780]}
            categoryId="practica_cuidado"
            localId="cluster-12"
            zoom={zoomLevel}
            variant="cluster"
            clusterCount={12}
            secondaryCategories={["momento_especial", "encuentro_ser_vivo"]}
          />
        </LeafletMapContainer>
      </div>
    </div>
  )
}
