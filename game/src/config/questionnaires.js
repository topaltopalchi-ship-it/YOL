// The specialist enters the validated Persian wording here. An empty `items` list is skipped.
// item: { id: "q1", text: "...", risk: true }  (risk: any value above 0 stops the game)
const FREQUENCY = [["هرگز", 0], ["چند روز", 1], ["بیشتر از نیمی از روزها", 2], ["تقریباً هر روز", 3]];

export const QUESTIONNAIRES = [
  { id: "PHQ9", afterRoom: 5, intro: "در دو هفته گذشته…", options: FREQUENCY, items: [] },
  { id: "GAD7", afterRoom: 10, intro: "در دو هفته گذشته…", options: FREQUENCY, items: [] },
  { id: "ASRS", afterRoom: 15, intro: "در شش ماه گذشته…", options: [["هرگز", 0], ["به‌ندرت", 1], ["گاهی", 2], ["اغلب", 3], ["خیلی اغلب", 4]], items: [] }
];

// For testing the screens only (?demoQuestions=1). Not a validated instrument.
export const DEMO_QUESTIONNAIRES = [
  { id: "DEMO", afterRoom: 1, intro: "نمونه آزمایشی", options: FREQUENCY, items: [
    { id: "d1", text: "نمونه: تمرکز کردن برایم سخت بوده است." },
    { id: "d2", text: "نمونه پرسش خطر: برای آزمایش صفحه هشدار.", risk: true }
  ] }
];
