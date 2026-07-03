
// --- EsDraw demo (appended to js/PreConfig.js by the Pages build) -------------
// Auto-load the 2.5D isometric shear plugin, registered in PostConfig.js, so the
// live editor boots with EsDraw active. The sample diagram is opened via the
// ?url= parameter set by the landing page (../index.html).
urlParams['p'] = (urlParams['p'] ? urlParams['p'] + ';' : '') + 'esdraw';
