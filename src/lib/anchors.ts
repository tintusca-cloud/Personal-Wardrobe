// Body anchor points for each model photo (pixels in the 1024×1536 source image), found by analysing each photo's silhouette
// and checked by eye. Used by the fitting engine to adapt garments to each body.
export interface Anchors {
  top: number; chin: number; bottom: number; cx: number;
  shY: number; shL: number; shR: number; aY: number;
  waistY: number; waistL: number; waistR: number; hipY: number; hipL: number; hipR: number; crotchY: number;
  elbowY: number; elbowL: number; elbowR: number; wristY: number; wristL: number; wristR: number;
  kneeY: number; kneeL: number; kneeR: number; ankleY: number; ankleL: number; ankleR: number; footL: number; footR: number;
}
export const PHOTO_W = 1024, PHOTO_H = 1536;
export const ANCHORS: Record<string, Anchors> = {
  ea_woman: {top:  16,  chin:  193,  bottom:  1519,  cx:  506,  shY:  317,  shL:  354,  shR:  661,  aY:  450,  waistY:  532,  waistL:  410,  waistR:  602,  hipY:  735,  hipL:  356,  hipR:  658,  crotchY:  790,  elbowY:  542,  elbowL:  351,  elbowR:  662,  wristY:  790,  wristL:  300,  wristR:  706,  kneeY:  1037,  kneeL:  428,  kneeR:  586,  ankleY:  1364,  ankleL:  397,  ankleR:  608,  footL:  392,  footR:  612},
  w_brunette_f: {top:  9,  chin:  187,  bottom:  1518,  cx:  508,  shY:  302,  shL:  355,  shR:  666,  aY:  449,  waistY:  529,  waistL:  411,  waistR:  604,  hipY:  713,  hipL:  359,  hipR:  659,  crotchY:  768,  elbowY:  539,  elbowL:  350,  elbowR:  657,  wristY:  768,  wristL:  315,  wristR:  693,  kneeY:  1024,  kneeL:  420,  kneeR:  589,  ankleY:  1363,  ankleL:  396,  ankleR:  605,  footL:  393,  footR:  612},
  w_blonde_f: {top:  18,  chin:  195,  bottom:  1514,  cx:  510,  shY:  303,  shL:  358,  shR:  668,  aY:  442,  waistY:  519,  waistL:  417,  waistR:  603,  hipY:  714,  hipL:  359,  hipR:  653,  crotchY:  769,  elbowY:  529,  elbowL:  355,  elbowR:  663,  wristY:  769,  wristL:  308,  wristR:  701,  kneeY:  1023,  kneeL:  418,  kneeR:  590,  ankleY:  1360,  ankleL:  383,  ankleR:  605,  footL:  382,  footR:  611},
  ea_man: {top:  20,  chin:  197,  bottom:  1516,  cx:  511,  shY:  324,  shL:  341,  shR:  681,  aY:  480,  waistY:  556,  waistL:  401,  waistR:  621,  hipY:  745,  hipL:  371,  hipR:  651,  crotchY:  800,  elbowY:  566,  elbowL:  315,  elbowR:  704,  wristY:  800,  wristL:  286,  wristR:  731,  kneeY:  1042,  kneeL:  420,  kneeR:  600,  ankleY:  1362,  ankleL:  393,  ankleR:  626,  footL:  364,  footR:  653},
  w_brunette_m: {top:  18,  chin:  192,  bottom:  1492,  cx:  507,  shY:  309,  shL:  331,  shR:  682,  aY:  467,  waistY:  547,  waistL:  393,  waistR:  620,  hipY:  743,  hipL:  364,  hipR:  651,  crotchY:  798,  elbowY:  557,  elbowL:  308,  elbowR:  703,  wristY:  798,  wristL:  274,  wristR:  736,  kneeY:  1031,  kneeL:  410,  kneeR:  602,  ankleY:  1340,  ankleL:  372,  ankleR:  633,  footL:  342,  footR:  663},
  w_blond_m: {top:  14,  chin:  191,  bottom:  1515,  cx:  514,  shY:  308,  shL:  343,  shR:  686,  aY:  469,  waistY:  551,  waistL:  401,  waistR:  627,  hipY:  749,  hipL:  364,  hipR:  663,  crotchY:  804,  elbowY:  561,  elbowL:  312,  elbowR:  711,  wristY:  804,  wristL:  279,  wristR:  734,  kneeY:  1043,  kneeL:  414,  kneeR:  607,  ankleY:  1360,  ankleL:  387,  ankleR:  628,  footL:  370,  footR:  648},
};
