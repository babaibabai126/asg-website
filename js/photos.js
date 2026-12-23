/* Pictures that ship with the site (assets/photos), chosen by product name.
   A photo uploaded in the admin panel always wins over these.
   photo:   the client's own photo of that product
   similar: a photo of a sister model, labelled "Similar model"
   render:  a 3D render of the type of product, labelled "3D view"        */
(function () {
  var photo = {
    "Geostrong DS24": "geostrong-ds24", "Bosch GOL26D": "bosch-gol26d", "Sokkia B40A": "sokkia-b40a",
    "Xplorer XAL32": "xplorer-xal32", "GeoMarq 2": "theodolite",
    "eTrex SE": "etrex-se", "eTrex 22x": "etrex-22x", "eTrex 32x": "etrex-32x", "12H": "gps-12h",
    "SP30 - For Sokkia": "sp30", "XSP30 - For Sokkia Big Plate": "xsp30", "GP30 - For Topcon": "gp30", "111 - For Leica": "prism-111",
    "MP30 - For Sokkia (0/-30)": "mp30", "MP175 - For Leica (17.5)": "mp175", "Sliding - Myzox style": "sliding-prism",
    "Reflect Target - For Leica": "reflect-target", "Reflect Sheet 3M": "reflect-sheet",
    "2 m in 4 sections": "gps-pole-4-section", "30 cm Extension": "pole-extension",
    "BDC70": "bdc70", "BDC71": "bdc71", "BDC72": "bdc72", "CDC68D": "cdc68d", "CDC77D": "cdc77d",
    "Stanley 100 m": "stanley-laser", "Bosch 30 m": "bosch-laser", "Prexiso 65 m": "prexiso-laser",
    "Analog - Langry": "hammer-langry", "Analog - Geostrong": "hammer-geostrong", "Analog - Geostar": "hammer-geostar",
    "Box for auto level": "box-level", "Box for total station": "box-total-station",
    "Tribrach adapter set": "tribrach-adapter", "Tribrach adapter set for Leica": "tribrach-adapter-leica",
    // names used before those four were added
    "Box": "box-level", "Tribrach": "tribrach-adapter", "Adapter": "tribrach-adapter-leica"
  };
  var similar = {
    "Bosch GOL32D": "bosch-gol26d", "MP0 - For Leica (0)": "mp175",
    "Stanley 40 m": "stanley-laser", "Stanley 60 m": "stanley-laser",
    "Bosch 40 m": "bosch-laser", "Bosch 50 m": "bosch-laser"
  };
  var render = {   // by sub-category
    "Pole for Prisms": "pole-prism", "Pole for GPS (DGPS)": "pole-gps", "Bipods": "bipod",
    "Tripods for Level": "tripod-level", "Tripods for Total Station": "tripod-ts", "Tripods for Prism Poles": "tripod-pole",
    "Aluminium": "staff", "Rodometer": "wheel"
  };
  var category = {
    "Levels & Theodolites": "xplorer-xal32", "GPS Handheld": "etrex-22x", "Prisms & Miniprisms": "gp30",
    "Reflectors": "reflect-target", "Poles & Bipods": "pole-prism", "Tripods": "tripod-ts", "Levelling Staffs": "staff",
    "Batteries & Chargers": "bdc72", "Laser Distance Meters": "stanley-laser", "Test Hammer": "hammer-geostrong", "Accessories": "tribrach-adapter-leica"
  };
  function key(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function index(map) { var o = {}; Object.keys(map).forEach(function (k) { o[key(k)] = "assets/photos/" + map[k] + ".webp"; }); return o; }
  photo = index(photo); similar = index(similar); render = index(render); category = index(category);

  // {src, kind} where kind is "photo", "similar", "render" or "none" (shown as a silhouette)
  window.ASG_PICTURE = function (p) {
    var n = key(p.name), s = key(p.sub_category);
    if (photo[n]) return { src: photo[n], kind: "photo" };
    if (similar[n]) return { src: similar[n], kind: "similar" };
    if (render[s]) return { src: render[s], kind: "render" };
    return { src: category[key(p.category)] || category.accessories, kind: "none" };
  };
  window.ASG_CATEGORY_PICTURE = function (name) { return category[key(name)] || category.accessories; };
})();
