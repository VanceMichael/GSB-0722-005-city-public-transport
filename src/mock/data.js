export const busLines = [
  {
    id: 'line_1',
    name: '1路',
    type: '常规公交',
    firstStation: '火车站',
    lastStation: '科技园',
    firstTime: '06:00',
    lastTime: '22:00',
    price: '2元',
    interval: '10-15分钟',
    direction: 'up',
    stations: [
      { id: 'st_1_1', name: '火车站', index: 1, lng: 116.397, lat: 39.908 },
      { id: 'st_1_2', name: '人民广场', index: 2, lng: 116.407, lat: 39.918 },
      { id: 'st_1_3', name: '市政府', index: 3, lng: 116.417, lat: 39.928 },
      { id: 'st_1_4', name: '商业中心', index: 4, lng: 116.427, lat: 39.938 },
      { id: 'st_1_5', name: '体育馆', index: 5, lng: 116.437, lat: 39.948 },
      { id: 'st_1_6', name: '医院', index: 6, lng: 116.447, lat: 39.958 },
      { id: 'st_1_7', name: '大学', index: 7, lng: 116.457, lat: 39.968 },
      { id: 'st_1_8', name: '科技园', index: 8, lng: 116.467, lat: 39.978 }
    ]
  },
  {
    id: 'line_2',
    name: '2路',
    type: '常规公交',
    firstStation: '汽车总站',
    lastStation: '开发区',
    firstTime: '06:00',
    lastTime: '21:30',
    price: '2元',
    interval: '12-18分钟',
    direction: 'up',
    stations: [
      { id: 'st_2_1', name: '汽车总站', index: 1, lng: 116.407, lat: 39.908 },
      { id: 'st_2_2', name: '人民广场', index: 2, lng: 116.407, lat: 39.918 },
      { id: 'st_2_3', name: '步行街', index: 3, lng: 116.417, lat: 39.928 },
      { id: 'st_2_4', name: '银行', index: 4, lng: 116.427, lat: 39.938 },
      { id: 'st_2_5', name: '学校', index: 5, lng: 116.437, lat: 39.948 },
      { id: 'st_2_6', name: '公园', index: 6, lng: 116.447, lat: 39.958 },
      { id: 'st_2_7', name: '开发区', index: 7, lng: 116.457, lat: 39.968 }
    ]
  },
  {
    id: 'line_3',
    name: '3路',
    type: '快速公交',
    firstStation: '机场',
    lastStation: '市中心',
    firstTime: '05:30',
    lastTime: '23:00',
    price: '3元',
    interval: '5-10分钟',
    direction: 'up',
    stations: [
      { id: 'st_3_1', name: '机场', index: 1, lng: 116.477, lat: 39.988 },
      { id: 'st_3_2', name: '高速路口', index: 2, lng: 116.467, lat: 39.978 },
      { id: 'st_3_3', name: '科技园', index: 3, lng: 116.467, lat: 39.978 },
      { id: 'st_3_4', name: '大学', index: 4, lng: 116.457, lat: 39.968 },
      { id: 'st_3_5', name: '体育馆', index: 5, lng: 116.437, lat: 39.948 },
      { id: 'st_3_6', name: '商业中心', index: 6, lng: 116.427, lat: 39.938 },
      { id: 'st_3_7', name: '市政府', index: 7, lng: 116.417, lat: 39.928 },
      { id: 'st_3_8', name: '市中心', index: 8, lng: 116.407, lat: 39.918 }
    ]
  },
  {
    id: 'line_4',
    name: '4路',
    type: '夜班车',
    firstStation: '火车站',
    lastStation: '汽车总站',
    firstTime: '22:00',
    lastTime: '04:00',
    price: '3元',
    interval: '30-60分钟',
    direction: 'up',
    stations: [
      { id: 'st_4_1', name: '火车站', index: 1, lng: 116.397, lat: 39.908 },
      { id: 'st_4_2', name: '人民广场', index: 2, lng: 116.407, lat: 39.918 },
      { id: 'st_4_3', name: '商业中心', index: 3, lng: 116.427, lat: 39.938 },
      { id: 'st_4_4', name: '步行街', index: 4, lng: 116.417, lat: 39.928 },
      { id: 'st_4_5', name: '汽车总站', index: 5, lng: 116.407, lat: 39.908 }
    ]
  },
  {
    id: 'line_5',
    name: '5路',
    type: '常规公交',
    firstStation: '西站',
    lastStation: '东站',
    firstTime: '06:00',
    lastTime: '22:00',
    price: '2元',
    interval: '8-12分钟',
    direction: 'up',
    stations: [
      { id: 'st_5_1', name: '西站', index: 1, lng: 116.387, lat: 39.898 },
      { id: 'st_5_2', name: '医院', index: 2, lng: 116.447, lat: 39.958 },
      { id: 'st_5_3', name: '学校', index: 3, lng: 116.437, lat: 39.948 },
      { id: 'st_5_4', name: '银行', index: 4, lng: 116.427, lat: 39.938 },
      { id: 'st_5_5', name: '公园', index: 5, lng: 116.447, lat: 39.958 },
      { id: 'st_5_6', name: '东站', index: 6, lng: 116.497, lat: 39.928 }
    ]
  }
]

export const stations = [
  { id: 'st_1_1', name: '火车站', lng: 116.397, lat: 39.908, lines: ['1路', '4路'] },
  { id: 'st_1_2', name: '人民广场', lng: 116.407, lat: 39.918, lines: ['1路', '2路', '3路', '4路'] },
  { id: 'st_1_3', name: '市政府', lng: 116.417, lat: 39.928, lines: ['1路', '3路'] },
  { id: 'st_1_4', name: '商业中心', lng: 116.427, lat: 39.938, lines: ['1路', '3路', '4路'] },
  { id: 'st_1_5', name: '体育馆', lng: 116.437, lat: 39.948, lines: ['1路', '3路', '5路'] },
  { id: 'st_1_6', name: '医院', lng: 116.447, lat: 39.958, lines: ['1路', '5路'] },
  { id: 'st_1_7', name: '大学', lng: 116.457, lat: 39.968, lines: ['1路', '2路', '3路'] },
  { id: 'st_1_8', name: '科技园', lng: 116.467, lat: 39.978, lines: ['1路', '3路'] },
  { id: 'st_2_1', name: '汽车总站', lng: 116.407, lat: 39.908, lines: ['2路', '4路'] },
  { id: 'st_2_3', name: '步行街', lng: 116.417, lat: 39.928, lines: ['2路', '4路'] },
  { id: 'st_2_4', name: '银行', lng: 116.427, lat: 39.938, lines: ['2路', '5路'] },
  { id: 'st_2_5', name: '学校', lng: 116.437, lat: 39.948, lines: ['2路', '5路'] },
  { id: 'st_2_6', name: '公园', lng: 116.447, lat: 39.958, lines: ['2路', '5路'] },
  { id: 'st_2_7', name: '开发区', lng: 116.457, lat: 39.968, lines: ['2路'] },
  { id: 'st_3_1', name: '机场', lng: 116.477, lat: 39.988, lines: ['3路'] },
  { id: 'st_3_2', name: '高速路口', lng: 116.467, lat: 39.978, lines: ['3路'] },
  { id: 'st_5_1', name: '西站', lng: 116.387, lat: 39.898, lines: ['5路'] },
  { id: 'st_5_6', name: '东站', lng: 116.497, lat: 39.928, lines: ['5路'] }
]

export const getLineByName = (name) => {
  return busLines.find(line => line.name === name)
}

export const getStationByName = (name) => {
  return stations.find(station => station.name === name)
}

export const searchLines = (keyword) => {
  if (!keyword) return busLines
  return busLines.filter(line => 
    line.name.includes(keyword) || 
    line.firstStation.includes(keyword) || 
    line.lastStation.includes(keyword)
  )
}

export const searchStations = (keyword) => {
  if (!keyword) return stations
  return stations.filter(station => station.name.includes(keyword))
}

export const getLinesByStation = (stationName) => {
  return busLines.filter(line => 
    line.stations.some(station => station.name === stationName)
  )
}

export const findTransferRoutes = (startStation, endStation) => {
  const routes = []
  
  const directLines = busLines.filter(line => {
    const hasStart = line.stations.some(s => s.name === startStation)
    const hasEnd = line.stations.some(s => s.name === endStation)
    if (hasStart && hasEnd) {
      const startIndex = line.stations.findIndex(s => s.name === startStation)
      const endIndex = line.stations.findIndex(s => s.name === endStation)
      return startIndex < endIndex
    }
    return false
  })
  
  if (directLines.length > 0) {
    routes.push({
      type: 'direct',
      transfers: 0,
      lines: directLines.map(line => ({
        line: line,
        startStation: startStation,
        endStation: endStation,
        stationCount: line.stations.findIndex(s => s.name === endStation) - 
                       line.stations.findIndex(s => s.name === startStation)
      })),
      duration: 30
    })
  }
  
  const startLines = busLines.filter(line => 
    line.stations.some(s => s.name === startStation)
  )
  const endLines = busLines.filter(line => 
    line.stations.some(s => s.name === endStation)
  )
  
  const transferStationsMap = new Map()
  
  startLines.forEach(startLine => {
    endLines.forEach(endLine => {
      if (startLine.id !== endLine.id) {
        startLine.stations.forEach(startLineStation => {
          endLine.stations.forEach(endLineStation => {
            if (startLineStation.name === endLineStation.name && 
                startLineStation.name !== startStation && 
                startLineStation.name !== endStation) {
              
              const startLineStartIndex = startLine.stations.findIndex(s => s.name === startStation)
              const startLineEndIndex = startLine.stations.findIndex(s => s.name === startLineStation.name)
              
              const endLineStartIndex = endLine.stations.findIndex(s => s.name === startLineStation.name)
              const endLineEndIndex = endLine.stations.findIndex(s => s.name === endStation)
              
              if (startLineStartIndex < startLineEndIndex && 
                  endLineStartIndex < endLineEndIndex) {
                
                const stationName = startLineStation.name
                if (!transferStationsMap.has(stationName)) {
                  transferStationsMap.set(stationName, {
                    startLines: [],
                    endLines: [],
                    startStation: startStation,
                    endStation: endStation,
                    transferStation: stationName
                  })
                }
                const routeInfo = transferStationsMap.get(stationName)
                
                if (!routeInfo.startLines.find(l => l.line.id === startLine.id)) {
                  routeInfo.startLines.push({
                    line: startLine,
                    startStation: startStation,
                    endStation: stationName,
                    stationCount: startLineEndIndex - startLineStartIndex
                  })
                }
                
                if (!routeInfo.endLines.find(l => l.line.id === endLine.id)) {
                  routeInfo.endLines.push({
                    line: endLine,
                    startStation: stationName,
                    endStation: endStation,
                    stationCount: endLineEndIndex - endLineStartIndex
                  })
                }
              }
            }
          })
        })
      }
    })
  })
  
  if (transferStationsMap.size > 0) {
    routes.push({
      type: 'transfer',
      transfers: 1,
      routes: Array.from(transferStationsMap.values()),
      duration: 45
    })
  }
  
  return routes
}

export const generateBusPositions = () => {
  const positions = []
  
  busLines.forEach(line => {
    const busCount = Math.floor(Math.random() * 3) + 2
    
    for (let i = 0; i < busCount; i++) {
      const stationIndex = Math.floor(Math.random() * (line.stations.length - 1))
      const progress = Math.random()
      
      const currentStation = line.stations[stationIndex]
      const nextStation = line.stations[stationIndex + 1] || line.stations[stationIndex]
      
      const lng = currentStation.lng + (nextStation.lng - currentStation.lng) * progress
      const lat = currentStation.lat + (nextStation.lat - currentStation.lat) * progress
      
      positions.push({
        id: `${line.id}_bus_${i}`,
        lineId: line.id,
        lineName: line.name,
        busNumber: `${line.name}路-${String(i + 1).padStart(3, '0')}`,
        currentStation: currentStation.name,
        nextStation: nextStation.name,
        lng: lng,
        lat: lat,
        progress: progress,
        speed: Math.floor(Math.random() * 20) + 30,
        passengers: Math.floor(Math.random() * 30) + 10
      })
    }
  })
  
  return positions
}
