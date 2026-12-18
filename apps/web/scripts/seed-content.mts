import { getAdminEntry, saveEntry } from "@mh/database";
import type { EntryInput } from "@mh/core";
import { seedEditorial } from "./editorial.mts";

const common = {
  kind:"projects",status:"published",visibility:"public",featured:true,
  category:null,tags:[],media:[],album:null,demo:"",projectStatus:"",
} as const;
const projects: [string, EntryInput][] = [
  ["4af621b8-2f4d-45d0-b278-cd4219826855",{
    ...common,tags:[],media:[],repository:"https://github.com/mhm1381s/GolangLearning",
    en:{slug:"golang-learning",title:"GolangLearning",summary:"A public repository for learning Go.",body:"Source and exercises are available in the linked public repository."},
    fa:{slug:"یادگیری-گو",title:"GolangLearning",summary:"مخزن عمومی برای یادگیری زبان Go.",body:"کدها و تمرین‌ها در مخزن عمومی پیوندشده در دسترس هستند."},
  }],
  ["a829fd7e-6cc7-46eb-ac03-93820ed800d2",{
    ...common,featured:false,tags:[],media:[],repository:"https://github.com/mhm1381s/guess_number_game1",
    en:{slug:"guess-the-number",title:"Guess the Number",summary:"A Python number-guessing game.",body:"In this game, the program guesses the number you have in mind between 1 and 99."},
    fa:{slug:"حدس-عدد",title:"حدس عدد",summary:"بازی حدس عدد با پایتون.",body:"برنامه عددی را که بین ۱ تا ۹۹ در ذهن دارید حدس می‌زند."},
  }],
  ["d26ee542-055d-433f-88b6-847bee33faab",{
    ...common,featured:false,tags:[],media:[],repository:"https://github.com/mhm1381s/JupyterProject",
    en:{slug:"jupyter-project",title:"JupyterProject",summary:"Public Jupyter notebooks from data science study.",body:"The notebooks are available in the linked public repository."},
    fa:{slug:"پروژه-ژوپیتر",title:"JupyterProject",summary:"دفترچه‌های عمومی ژوپیتر برای مطالعهٔ علم داده.",body:"دفترچه‌ها در مخزن عمومی پیوندشده در دسترس هستند."},
  }],
];
export async function seedPublicContent() {
  for (const [id, input] of projects) {
    if (!await getAdminEntry(id)) await saveEntry(id,input);
  }
  await seedEditorial();
}
