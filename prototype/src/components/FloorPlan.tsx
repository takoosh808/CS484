import { corridors, rooms } from '../data/building.ts'
import type { MapState, Point } from '../engine/types.ts'

const path = (points: Point[]) => points.map(([x, y]) => `${x},${y}`).join(' ')

function describe({ floor, uncertain, route, blocked }: MapState) {
  const where = uncertain ? 'THEIA does not know where the user is' : 'The user is marked with a dot'
  const cart = blocked ? ' A cart blocks one hallway.' : ''
  return `Floor ${floor} of the fictional building. ${where}.${route ? ' The planned route is dashed.' : ''}${cart}`
}

export function FloorPlan({ map }: { map: MapState }) {
  const [x, y] = map.user
  const halls = [...corridors[map.floor], ...(map.extraCorridors ?? [])]
  return (
    <>
      <h3>Floor plan: floor {map.floor}</h3>
      <svg className="map" viewBox="0 0 330 220" role="img" aria-label={describe(map)}>
        {/* Black wide line under a white one draws each corridor's two walls. */}
        {halls.map((line) => (
          <polyline key={`wall-${path(line)}`} points={path(line)} fill="none" stroke="#000" strokeWidth="24" strokeLinecap="square" />
        ))}
        {halls.map((line) => (
          <polyline key={`hall-${path(line)}`} points={path(line)} fill="none" stroke="#fff" strokeWidth="21" strokeLinecap="square" />
        ))}
        {rooms[map.floor].map((room) => (
          <g key={room.label}>
            <rect x={room.x} y={room.y} width={room.width} height={room.height} fill="#fff" stroke="#000" />
            <text x={room.x + room.width / 2} y={room.y + room.height / 2} textAnchor="middle" dominantBaseline="central">
              {room.label}
            </text>
          </g>
        ))}
        {map.route && <polyline points={path(map.route)} fill="none" stroke="#000" strokeWidth="2.5" strokeDasharray="6 4" />}
        {map.blocked && (
          <g>
            <rect x={map.blocked[0] - 8} y={map.blocked[1] - 10} width="16" height="20" fill="#000" />
            <text x={map.blocked[0]} y={map.blocked[1] + 24} textAnchor="middle">
              Cart
            </text>
          </g>
        )}
        {map.uncertain ? (
          <g>
            <circle cx={x} cy={y} r="13" fill="#fff" stroke="#000" strokeWidth="2" strokeDasharray="4 3" />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central">
              ?
            </text>
          </g>
        ) : (
          <circle cx={x} cy={y} r="7" fill="#000" stroke="#fff" strokeWidth="2" />
        )}
        <text x="12" y="208">
          North is up
        </text>
      </svg>
      <p className="note">
        {map.uncertain ? 'The ? means THEIA does not know this position.' : 'The dot is the user. This view is not part of the app.'}
      </p>
    </>
  )
}
