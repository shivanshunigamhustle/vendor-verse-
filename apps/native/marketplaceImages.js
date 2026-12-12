const categories = {
  'plumbing': require('./assets/category-images/plumbing.jpg'),
  'electrical and ac repair': require('./assets/category-images/electrical-ac-repair.jpg'),
  'home cleaning': require('./assets/category-images/home-cleaning.jpg'),
  'carpentry': require('./assets/category-images/carpentry.jpg'),
  'event catering': require('./assets/category-images/event-catering.jpg'),
  'hardware and building materials': require('./assets/category-images/hardware-building-materials.jpg'),
  'paints and finishing': require('./assets/category-images/paints-finishing.jpg'),
}
const vendors = {
  'Royal Rasoi Caterers': require('./assets/vendors/royal-rasoi-catering-under-130kb.jpg'),
  'Pink City Hardware Supply': require('./assets/vendors/pink-city-hardware-under-130kb.jpg'),
  'Choudhary Woodworks': require('./assets/vendors/choudhary-woodworks-under-130kb.jpg'),
}
const listings = {
  'Wedding catering, per plate': require('./assets/customer-home/01_wedding_catering.jpg'),
  'Modular switch and socket set': require('./assets/customer-home/02_modular_switch_socket.jpg'),
  'Corporate lunch boxes': require('./assets/customer-home/03_corporate_lunch_boxes.jpg'),
  'Furniture repair and polishing': require('./assets/customer-home/04_furniture_repair_polishing.jpg'),
  'PPC cement, 50 kg': require('./assets/customer-home/05_ppc_cement_50kg.jpg'),
  'Bathroom fittings installation': require('./assets/customer-home/06_bathroom_plumbing_installation.jpg'),
  'Wall putty, 40 kg': require('./assets/customer-home/07_wall_putty_40kg.jpg'),
  'Sofa and carpet shampooing': require('./assets/customer-home/08_sofa_carpet_shampooing.jpg'),
  'CPVC pipe, 1 inch, 3 m length': require('./assets/customer-home/09_cpvc_pipe_1inch_3m.jpg'),
  'Custom wardrobe, made on site': require('./assets/customer-home/10_custom_wardrobe_made_on_site.jpg'),
  'Interior emulsion paint, 20 L': require('./assets/customer-home/11_interior_emulsion_paint_20l.jpg'),
  'Full home deep cleaning': require('./assets/customer-home/12_full_home_deep_cleaning.jpg'),
}
export const vendorImage = name => vendors[name]
export const categoryImage = name => categories[String(name || '').trim().toLowerCase().replace(/\s*&\s*/g, ' and ')]
export const listingImage = item => listings[item?.title] || categoryImage(item?.categoryName)
