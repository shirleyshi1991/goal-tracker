/** 写表 */

/** 按日期找行；没有就在 A 列最后一条数据下面新建。只写有值的格子。 */
function upsertRow_(sh, day, v) {
  const hasData = [v.steps, v.azm, v.weight, v.exMin, v.burned].some(x => x !== undefined && x !== null);
  if (!hasData) return false;

  const colA = sh.getRange(2, COL.date, sh.getMaxRows() - 1, 1).getValues();
  let row = -1, lastFilled = 1;
  for (let i = 0; i < colA.length; i++) {
    if (colA[i][0] === '' || colA[i][0] === null) continue;
    lastFilled = i + 2;
    if (dayStr_(colA[i][0]) === day) row = i + 2;
  }
  if (row === -1) {
    row = lastFilled + 1;
    const [y, m, d] = day.split('-').map(Number);
    sh.getRange(row, COL.date).setValue(new Date(y, m - 1, d)).setNumberFormat('yyyy-mm-dd');
  }

  if (v.steps !== undefined) sh.getRange(row, COL.steps).setValue(v.steps);
  if (v.azm !== undefined) sh.getRange(row, COL.azm).setValue(v.azm);
  if (v.exNames !== undefined) sh.getRange(row, COL.exNames).setValue(v.exNames);
  if (v.exMin !== undefined) sh.getRange(row, COL.exMin).setValue(v.exMin);
  if (v.weight !== undefined) sh.getRange(row, COL.weight).setValue(v.weight);
  sh.getRange(row, COL.source).setValue(SOURCE_LABEL);
  if (v.burned !== undefined) sh.getRange(row, COL.burned).setValue(v.burned);
  return true;
}
