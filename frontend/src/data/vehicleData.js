export const vehicleData = {
  Toyota: ['Corolla', 'Camry', 'Highlander', 'RAV4', 'Tacoma', 'Tundra', 'Prius', 'Yaris', 'Vios', 'Land Cruiser'],
  Honda: ['Civic', 'Accord', 'CR-V', 'Pilot', 'Fit', 'Jazz', 'City', 'Odyssey', 'Ridgeline'],
  Hyundai: ['Elantra', 'Sonata', 'Santa Fe', 'Tucson', 'i10', 'i20', 'Creta', 'Venue', 'Kona'],
  Kia: ['Cerato', 'Optima', 'Sorento', 'Sportage', 'Picanto', 'Rio', 'Seltos', 'Sonet'],
  Maruti: ['Swift', 'Dzire', 'Alto', 'Vitara Brezza', 'Ertiga', 'Ciaz', 'S-Cross', 'Ignis'],
  Suzuki: ['Swift', 'Vitara', 'Ertiga', 'Jimny', 'Celerio', 'Baleno', 'Wagon R'],
  Chevrolet: ['Spark', 'Beat', 'Cruze', 'Enjoy', 'Trailblazer'],
  Mahindra: ['XUV500', 'XUV300', 'Bolero', 'Scorpio', 'Thar', 'Marazzo'],
  Tata: ['Nexon', 'Harrier', 'Safari', 'Altroz', 'Tigor', 'Punch', 'Tiago'],
  Volkswagen: ['Polo', 'Vento', 'Passat', 'Jetta', 'Tiguan'],
  Skoda: ['Rapid', 'Octavia', 'Superb', 'Karoq'],
  BMW: ['X1', 'X3', 'X5', '3 Series', '5 Series', '7 Series'],
  Audi: ['A3', 'A4', 'A6', 'Q3', 'Q5', 'Q7'],
  Mercedes: ['A-Class', 'C-Class', 'E-Class', 'GLE', 'GLC', 'GLA'],
  Lexus: ['ES', 'LS', 'RX', 'NX', 'UX'],
  Ford: ['EcoSport', 'Endeavour', 'Figo', 'Aspire', 'Mustang'],
  Jaguar: ['XE', 'XF', 'F-Pace'],
  Nissan: ['Datsun', 'Micra', 'Altima', 'Qashqai', 'X-Trail'],
  Renault: ['Kwid', 'Duster', 'Captur', 'Lodgy'],
  Citroen: ['C1', 'C3', 'C5 Aircross'],
  BYD: ['Yuan', 'Song', 'Qin', 'Han'],
  MG: ['Hector', 'Astor', 'ZS EV', 'Comet'],
  Jeep: ['Compass', 'Wrangler', 'Cherokee'],
  Bajaj: ['RE', 'Qute'],
  Auto: ['Rickshaw', 'Tuk Tuk'],
  Isuzu: ['D-Max', 'MU-X'],
  Mitsubishi: ['Outlander', 'Cedia']
};

export const makes = Object.keys(vehicleData).sort();

export const getModelsByMake = (make) => {
  return vehicleData[make] || [];
};
