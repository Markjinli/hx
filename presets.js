/**
 * "Good news" presets: every template dresses an everyday trivial thing in
 * full wedding-invitation attire. The first two fields still look like a
 * couple's names on the red 囍 cover, which is the whole joke.
 */

function localDateISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function upcomingWeekday(date, targetDay) {
  const diff = (targetDay - date.getDay() + 7) % 7;
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff, 12);
  return localDateISO(copy);
}

export const PRANK_PRESETS = Object.freeze([
  Object.freeze({
    id: "dinner",
    emoji: "🍲",
    label: "公司聚餐",
    subtitle: "同事局，谁也别请假",
    build(now = new Date()) {
      return {
        personA: "公司",
        personB: "聚餐",
        date: upcomingWeekday(now, 5),
        time: "18:30",
        venue: "公司楼下 · 聚餐点",
        address: "改成你们实际去的店名或地址",
        message: "良辰已定，薄宴备好。诚邀您见证我们部门本月最后一次团结……好了不装了，就是公司聚餐，不许请假。",
        coords: "",
        reason: "其实只是公司聚餐",
        gift: "随礼方式：人到就行，顺便夸两句工资",
      };
    },
  }),
  Object.freeze({
    id: "thursday",
    emoji: "🍗",
    label: "疯狂星期四",
    subtitle: "V我50，共赴盛宴",
    build(now = new Date()) {
      return {
        personA: "我",
        personB: "疯狂星期四",
        date: upcomingWeekday(now, 4),
        time: "11:00",
        venue: "肯德基（就近门店）",
        address: "找家最近的就行，我不挑",
        message: "兹定于吉日举行世纪大典，诚邀您共同见证……好了不装了，今天疯狂星期四，V我 50。",
        coords: "",
        reason: "疯狂星期四 · V我50",
        gift: "随礼方式：V我50，转账备注「新婚快乐」",
      };
    },
  }),
  Object.freeze({
    id: "milk-tea",
    emoji: "🧋",
    label: "奶茶凑单",
    subtitle: "第二杯半价，缺个你",
    build(now = new Date()) {
      return {
        personA: "奶茶",
        personB: "第二杯半价",
        date: localDateISO(now),
        time: "15:00",
        venue: "楼下奶茶店",
        address: "填具体门店，方便一键导航",
        message: "两姓之好，第二杯半价。特设茶席，诚邀您一同凑单，共赴三分糖之约。",
        coords: "",
        reason: "奶茶第二杯半价，缺个凑单的",
        gift: "随礼方式：帮我点一杯，少冰三分糖",
      };
    },
  }),
  Object.freeze({
    id: "launch",
    emoji: "🚀",
    label: "项目上线",
    subtitle: "庆祝终于不用改需求",
    build(now = new Date()) {
      return {
        personA: "项目",
        personB: "终于上线",
        date: localDateISO(now),
        time: "19:00",
        venue: "庆功宴 · 待定",
        address: "填餐厅地址，方便大家赴宴",
        message: "历经九九八十一版需求，良辰终至。谨备薄酒，庆祝上线，现场禁止讨论 bug。",
        coords: "",
        reason: "版本上线庆功，终于能喘口气",
        gift: "随礼方式：到场鼓掌，别提需求变更",
      };
    },
  }),
  Object.freeze({
    id: "payday",
    emoji: "💰",
    label: "发薪日",
    subtitle: "普天同庆，工资到账",
    build(now = new Date()) {
      return {
        personA: "工资",
        personB: "终于到账",
        date: localDateISO(now),
        time: "10:00",
        venue: "全体工位 / 楼下咖啡",
        address: "",
        message: "喜报：本月薪资已安全落袋。特发此帖，与诸位同贺，今晚给自己加个鸡腿。",
        coords: "",
        reason: "发工资了，庆祝一下",
        gift: "随礼方式：不必随礼，帮我点个赞",
      };
    },
  }),
  Object.freeze({
    id: "hotpot",
    emoji: "🌶️",
    label: "周五火锅",
    subtitle: "天冷了，开会不如开锅",
    build(now = new Date()) {
      return {
        personA: "火锅",
        personB: "星期五",
        date: upcomingWeekday(now, 5),
        time: "18:00",
        venue: "火锅店（全员集合）",
        address: "填具体地址，地图一键直达",
        message: "良辰已定，红汤已沸。诚邀您携带空肚子前来，见证毛肚与肥牛的幸福时刻。",
        coords: "",
        reason: "周五了，约个火锅局",
        gift: "随礼方式：带个能吃的胃",
      };
    },
  }),
  Object.freeze({
    id: "weekend",
    emoji: "🛋️",
    label: "周末躺平",
    subtitle: "谢绝赴约，勿念",
    build(now = new Date()) {
      return {
        personA: "周末",
        personB: "躺平",
        date: upcomingWeekday(now, 6),
        time: "00:00",
        venue: "我家沙发",
        address: "不对外公布",
        message: "本周末举行闭门大典，谢绝一切邀约。若有急事，请下周一再祝福我。",
        coords: "",
        reason: "周末不营业，谁也别找我",
        gift: "随礼方式：别发消息，就是最大的祝福",
      };
    },
  }),
  Object.freeze({
    id: "custom",
    emoji: "✍️",
    label: "自己写一桩",
    subtitle: "空白喜帖，自由发挥",
    build(now = new Date()) {
      return {
        personA: "",
        personB: "",
        date: localDateISO(now),
        time: "",
        venue: "",
        address: "",
        message: "",
        coords: "",
        reason: "",
        gift: "",
      };
    },
  }),
]);

export function presetById(id) {
  return PRANK_PRESETS.find((preset) => preset.id === id) ?? null;
}
