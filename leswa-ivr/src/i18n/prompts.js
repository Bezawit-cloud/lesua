/**
 * IVR prompt catalogue, in Amharic (default), Afaan Oromoo, Tigrinya and
 * English. Every fixed prompt is also a recording slot: the audio key is the
 * prompt id, saved as audio/<language>/<id>.mp3 (see public/audio/README.txt).
 *
 * These drafts still need review by fluent speakers before public use.
 */

export const PROMPTS = {
  welcome: {
    am: "እንኳን ወደ ለሷ መጣሽ። ብቻሽ አይደለሽም። መሰማት፣ መከበርና መደገፍ ይገባሻል። እኛ አማራጮችሽን እንድትረዳና የሚያስፈልግሽን ድጋፍ እንድታገኝ ለመርዳት እዚህ ነን። እባክሽ ቋንቋሽን ምረጪ። ለአማርኛ አንድ ተጫኚ። ለአፋን ኦሮሞ ሁለት ተጫኚ። ለትግርኛ ሶስት ተጫኚ። ለእንግሊዝኛ አራት ተጫኚ።",
    om: "Baga gara Lesua dhuftu. Kophaa qabdu hin turre. Dhaggeeffatamuu, kabajamuu fi deeggaramuu qabdu. Nuti filannoo keessan akka hubattanii fi deeggarsa isin barbaachisu akka argattan gargaaruuf as jirra. Maaloo afaan filadhaa. Amaariffaaf 1. Afaan Oromoof 2. Tigirinyaaf 3. Ingiliffaaf 4.",
    ti: "እንቋዕ ናብ ለሷ ብደሓን መጻእኺ። በይንኺ ኣይኮንኪን። ምስማዕ፣ ምኽባርን ምድጋፍን ይግባእኪ። ንሕና ኣማራጫትክን ክትርዳኢን ከምኡውን እትደልዪዮ ደገፍ ክትረኽቢን ንሕግዘኪ ኢና ኣብዚ ዘለና። በጃኺ ቋንቋኺ ምረጺ። ንኣምሓርኛ ሓደ ጠውቒ። ንኣፋን ኦሮሞ ክልተ ጠውቒ። ንትግርኛ ሰለስተ ጠውቒ። ንእንግሊዝኛ ኣርባዕተ ጠውቒ።",
    en: "Welcome to Lesua. You are not alone. You deserve to be heard, respected, and supported. We are here to help you understand your options and find the support you need. Please choose your preferred language. Press 1 for Amharic. Press 2 for Afaan Oromoo. Press 3 for Tigrinya. Press 4 for English.",
  },

  menu: {
    am: "ዋና ምርጫ። ለአደጋ ጊዜ እርዳታ አንድ ተጫኚ። ለሕክምና ድጋፍ ሁለት ተጫኚ። ለሕግ ድጋፍ ሶስት ተጫኚ። ለስነ-ልቦና ድጋፍ አራት ተጫኚ። የጥያቄሽን ሂደት ለመከታተል አምስት ተጫኚ። መረጃ ለመስማት ስድስት ተጫኚ። ምርጫውን እንደገና ለመስማት ሰባት ተጫኚ። ወደ ኋላ ለመመለስ ዘጠኝ፣ ለመድገም ዜሮ ተጫኚ። ጥሪውን በማንኛውም ጊዜ ማቋረጥ ትችያለሽ።",
    om: "Menu guddaa. Gargaarsa ariifachiisaaf 1 tuqi. Deeggarsa fayyaaf 2 tuqi. Deeggarsa seeraaf 3 tuqi. Deeggarsa sammuuf 4 tuqi. Adeemsa gaaffii keessan ilaaluuf 5 tuqi. Odeeffannoo dhaggeeffachuuf 6 tuqi. Menu ammas dhaggeeffachuuf 7 tuqi. Duubatti deebi'uuf 9, irra deebi'uuf 0 tuqi. Yeroo barbaaddan bilbila addaan gochuu dandeessu.",
    ti: "ቀንዲ መርሓጎ። ንህጹጽ ሓገዝ ሓደ ጠውቒ። ንሕክምናዊ ደገፍ ክልተ ጠውቒ። ንሕጋዊ ደገፍ ሰለስተ ጠውቒ። ንስነ-ልቦናዊ ደገፍ ኣርባዕተ ጠውቒ። ናይ ሕቶኺ መስርሕ ንምክትታል ሓሙሽተ ጠውቒ። ሓበሬታ ንምስማዕ ሽዱሽተ ጠውቒ። መርሓጎ እንደገና ንምስማዕ ሸውዓተ ጠውቒ። ንድሕሪት ንምምላስ ትሽዓተ፣ ንምድግጋም ዜሮ ጠውቒ። ኣብ ዝኾነ ግዜ ጻውዒቱ ክትትርፍ ትኽእሊ።",
    en: "Main menu. Press 1 for emergency help. Press 2 for medical support. Press 3 for legal support. Press 4 for psychological support. Press 5 to check your request progress. Press 6 to hear information. Press 7 to hear the menu again. Press 9 to go back, and 0 to repeat. You may end the call at any time.",
  },

  emergency: {
    am: "የአደጋ ጊዜ እርዳታ። መስማሚያ ቁጥሮች የሚከተሉት ናቸው። ፖሊስ፦ ዘጠኝ ዘጠኝ አንድ። የኢትዮጵያ ቀይ መስቀል አምቡላንስ፦ ዘጠኝ ዜሮ ሰባት። የስርዓተ-ጾታ ጥቃት መስመር፦ ሰባት ሰባት አንድ አንድ። የሰዎች ዝውውር ማስጠንቀቂያ መስመር፦ ስምንት ሰባት ዘጠኝ ሰባት። እባክሽ አስተውዪ፦ እኛ ቁጥሮቹን ብቻ ነን የምንሰጥ። እኛ ፖሊስም ሆነ አምቡላንስ አንልክም። ዝርዝሩን እንደገና ለመስማት ዜሮ ተጫኚ። ወደ ዋና ምርጫ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Gargaarsa ariifachiisaa. Lakkoofsi quunnamtii kanneen akka armaan gadii ti. Poolisii: 9 9 1. Ambuulaansii Dachaa Diimaan Itoophiyaa: 9 0 7. Bilbila miidhaa saalaa: 7 7 1 1. Bilbila akeekkachiisa nama daddaruu: 8 7 9 7. Maaloo hubadhu: nuti lakkoofsota qofa kennina. Poolisii yookaan ambuulaansii hin erginu. Irra deebi'uuf 0 tuqi. Menu guddaatti deebi'uuf 9 tuqi.",
    ti: "ናይ ህጹጽ ሓገዝ። መራኸቢ ቁጽርታት እዞም እዮም። ፖሊስ፦ ትሽዓተ ትሽዓተ ሓደ። ናይ ኢትዮጵያ ቀያሕ መስቀል ኣምቡላንስ፦ ትሽዓተ ዜሮ ሸውዓተ። ናይ ጾታዊ ጥቃት መስመር፦ ሸውዓተ ሸውዓተ ሓደ ሓደ። ናይ ሰብ ዝውውር መስመር፦ ሸሞንተ ሸውዓተ ትሽዓተ ሸውዓተ። በጃኺ ኣስተውዒሊ፦ ንሕና ቁጽርታት ጥራይ ኢና ንህብ። ንፖሊስ ወይ ኣምቡላንስ ኣናይናይን። ዝርዝሩ እንደገና ንምስማዕ ዜሮ ጠውቒ። ናብ ቀንዲ መርሓጎ ንምምላስ ትሽዓተ ጠውቒ።",
    en: "Emergency help. The contact numbers are as follows. Police: 9 9 1. Ethiopian Red Cross ambulance: 9 0 7. Gender based violence hotline: 7 7 1 1. Anti human trafficking hotline: 8 7 9 7. Please note: we give numbers only. We do not send police or an ambulance for you. Press 0 to hear the list again. Press 9 to return to the main menu.",
  },

  "info-menu": {
    am: "መረጃ። ስለ ስርዓተ-ጾታ ጥቃት ለመስማት አንድ። ስለ መብቶችና ድጋፍ አማራጮች ሁለት። የሕክምና እርዳታ ስለማግኘት ሶስት። ስለ ሕግ ድጋፍ አራት። ስለ ስነ-ልቦና ድጋፍ አምስት። ስለ ግል ደህንነት እቅድ ስድስት። ለሷ ጥያቄንና ፈቃድን እንዴት እንደሚያስተናግድ ሰባት። ለመድገም ዜሮ፣ ወደ ዋና ምርጫ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Odeeffannoo. Waa'ee miidhaa saalaa barachuuf 1. Waa'ee mirgaa fi filannoo deeggarsaa 2. Gargaarsa fayyaa akka argattu 3. Deeggarsa seeraa 4. Deeggarsa sammuu 5. Karoora nagaa dhuunfaa 6. Lesua gaaffii fi hayyama akkamitti hojjatu 7. Irra deebi'uuf 0, menu guddaatti deebi'uuf 9 tuqi.",
    ti: "ሓበሬታ። ብዛዕባ ጾታዊ ጥቃት ንምስማዕ ሓደ። ብዛዕባ መሰላትን ኣማራጫት ደገፍን ክልተ። ሕክምናዊ ሓገዝ ከመይ ከም እትረክቢ ሰለስተ። ሕጋዊ ደገፍ ኣርባዕተ። ስነ-ልቦናዊ ደገፍ ሓሙሽተ። ናይ ውልቂ ድሕነት መደብ ሽዱሽተ። ለሷ ሕቶን ፍቓድን ከመይ ከም ዝሕብስ ሸውዓተ። እንደገና ዜሮ፣ ናብ ቀንዲ መርሓጎ ትሽዓተ ጠውቒ።",
    en: "Information. Press 1 to hear about gender based violence. Press 2 for rights and support options. Press 3 for getting medical help. Press 4 for legal support. Press 5 for emotional and psychological support. Press 6 for personal safety planning. Press 7 for how Lesua handles requests and consent. Press 0 to repeat, press 9 to return to the main menu.",
  },

  "info-topic": {
    am: "{title}። {body} ወደ መረጃ ምርጫ ለመመለስ ዘጠኝ፣ ለመድገም ዜሮ ተጫኚ።",
    om: "{title}. {body} Gara menu odeeffannootti deebi'uuf 9, irra deebi'uuf 0 tuqi.",
    ti: "{title}። {body} ናብ መርሓጎ ሓበሬታ ትሽዓተ፣ እንደገና ዜሮ ጠውቒ።",
    en: "{title}. {body} Press 9 to return to the information menu, press 0 to repeat.",
  },

  unavailable: {
    am: "ይቅርታ፣ ይህ አማራጭ አሁን አይገኝም። የአደጋ ጊዜ ቁጥሮችን ለመስማት አንድ፣ መረጃ ለመስማት ስድስት፣ ወደ ዋና ምርጫ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Dhiifama, filannoon kun amma hin argamu. Lakkoofsa ariifachiisaa dhaggeeffachuuf 1, odeeffannoo dhaggeeffachuuf 6, menu guddaatti deebi'uuf 9 tuqi.",
    ti: "ይቕረታ፣ እዚ ኣማራጫ ሕጂ ኣይርከብን። ናይ ህጹጽ ቁጽርታት ንምስማዕ ሓደ፣ ሓበሬታ ንምስማዕ ሽዱሽተ፣ ናብ ቀንዲ መርሓጎ ትሽዓተ ጠውቒ።",
    en: "Sorry, that option is not available right now. Press 1 for emergency numbers. Press 6 for information. Press 9 to return to the main menu.",
  },

  invalid: {
    am: "ይቅርታ፣ ይህ አማራጭ በዚህ ምርጫ የለም።",
    om: "Dhiifama, filannoon kun menu kana keessa hin jiru.",
    ti: "ይቕረታ፣ እዚ ኣማራጫ ኣብዚ መርሓጎ የለን።",
    en: "Sorry, that option is not available in this menu.",
  },

  "invalid-time": {
    am: "ያስገባሽው ሰዓት አልተረዳም። ከ0 0 0 0 እስከ 2 3 5 9 ባለ አራት አሃዝ አስገቢ። ለምሳሌ ከሰዓት 2:30 ለማለት 1 4 3 0 አስገቢ። የመጨረሻውን አሃዝ ለማጥፋት ኮከብ፣ ለማረጋገጥ ሃሽ ተጫኚ።",
    om: "Sa'aatiin galchite hin hubannu. Lakkoofsa afur, 0 0 0 0 hanga 2 3 5 9 galchi. Fakkeenyaaf waaree booda 2:30 jechuu yoo barbaadde 1 4 3 0 galchi. Haquuf * tuqi, mirkaneessuuf # tuqi.",
    ti: "ዝኣእተኺዮ ሰዓት ኣይተረድአን። ካብ 0 0 0 0 ክሳብ 2 3 5 9 ኣርባዕተ ኣሃዝ ኣእትዊ። ንኣብነት ድሕሪ ሰዓት 2:30 ንምግላጽ 1 4 3 0 ኣእትዊ። ንምስራዝ ኮከብ፣ ንምርግጋጽ ሃሽ ጠውቒ።",
    en: "That time was not understood. Please enter four digits, from 0 0 0 0 to 2 3 5 9. For example, for 2:30 in the afternoon enter 1 4 3 0. Press star to delete, press hash to confirm.",
  },

  "support-intro": {
    am: "{category} ድጋፍ መርጠሻል። ለሷ ስለ ጥያቄሽ የድጋፍ ቡድናችን ከ{partner} ጋር እንዲስተባበር ጥያቄ ማስመዝገብ ትችያለሽ። እንዲያገኙሽ? ለአዎ አንድ ተጫኚ። ለአይ ሁለት ተጫኚ። ለመድገም ዜሮ፣ ወደ ዋና ምርጫ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Deeggarsa {category} filatte. Lesua gaaffii keessan galmeessuun gareen deeggarsaa keenya {partner} wajjin akka qindeessu gochuu dandeessa. Gareen deeggarsaa keenya si quunnamuu barbaadda? Eeyyeeff 1. Lakkiif 2. Irra deebi'uuf 0, menu guddaatti deebi'uuf 9 tuqi.",
    ti: "{category} ደገፍ መሪጽኪ። ለሷ ብዛዕባ ሕቶኺ ሕቶ ኣቕሪቡ ጋንንታዊ ደገፍና ምስ {partner} ክትሰማማዕ ይኽእል። ጋንንታዊ ደገፍና ክትራኸበኪ ትደልዪ? እወ 1. ኣይኮነን 2. እንደገና ንምስማዕ 0, ናብ ቀንዲ መርሓጎ 9 ጠውቒ።",
    en: "You selected {category} support. Lesua can record a request and ask our support team to coordinate with {partner}. Would you like a member of the Lesua support team to contact you? Press 1 for yes. Press 2 for no. Press 0 to repeat, press 9 to return to the main menu.",
  },

  "contact-time": {
    am: "የድጋፍ ቡድናችን እንዲያገኙሽ ከፈለግሽ፣ ለመገናኛ ምቹ የሆነውን ሰዓት ምረጪ። ለጠዋት፣ ከ6 ሰዓት እስከ 12 ሰዓት፣ አንድ ተጫኚ። ከሰዓት በኋላ፣ ከ12 ሰዓት እስከ 6 ሰዓት፣ ሁለት ተጫኚ። ምሽት፣ ከ6 ሰዓት እስከ 10 ሰዓት፣ ሶስት ተጫኚ። ልዩ ሰዓት ለመምረጥ አራት ተጫኚ። ጥሪ ካልተፈለገ ወይም ሌላ የመገናኛ መንገድ ከመረጥሽ አምስት ተጫኚ። ለመድገም ዜሮ፣ ወደ ኋላ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Gareen deeggarsaa keenya si quunnamuu yoo barbaadde, yeroo quunnamtii isiniif mijata filadhaa. Ganama, sa'aatii 6 hanga 12, 1 tuqi. Waaree booda, sa'aatii 12 hanga 18, 2 tuqi. Galgala, sa'aatii 18 hanga 22, 3 tuqi. Yeroo adda ta'e filachuuf 4 tuqi. Bilbila yoo hin barbaadne yookaan mala quunnamtii biraa filachuuf 5 tuqi. Irra deebi'uuf 0, duubatti deebi'uuf 9 tuqi.",
    ti: "ጋንንታዊ ደገፍና ክትራኸበኪ እንተደሊኺ፣ ንርክብ ዝምችእ ግዜ ምረጺ። ቅድሚ ሰዓት፣ ካብ 6 ክሳብ 12፣ ሓደ ጠውቒ። ድሕሪ ሰዓት፣ ካብ 12 ክሳብ 6፣ ክልተ ጠውቒ። ምሽት፣ ካብ 6 ክሳብ 10፣ ሰለስተ ጠውቒ። ፍሉይ ግዜ ንምምራጽ ኣርባዕተ ጠውቒ። ጻውዒት እንተዘይደሊኺ ወይ ካልእ መገዲ ርክብ ክትመርጺ ሓሙሽተ ጠውቒ። እንደገና ንምስማዕ ዜሮ፣ ንድሕሪት ንምምላስ ትሽዓተ ጠውቒ።",
    en: "If you would like our support team to contact you, please choose a time when it is safe for you to receive a call. For morning, 6 AM to 12 PM, press 1. For afternoon, 12 PM to 6 PM, press 2. For evening, 6 PM to 10 PM, press 3. To give a specific time, press 4. For no calls, or to choose another contact method, press 5. Press 0 to repeat, press 9 to go back.",
  },

  "specific-time": {
    am: "በቁልፍ ሰሌዳው ሰዓቱን አስገቢ። አራት አሃዞች ብቻ። ለምሳሌ ከሰዓት 2:30 ለማለት 1 4 3 0 አስገቢ። ለማረጋገጥ ሃሽ ተጫኚ። የመጨረሻውን አሃዝ ለማጥፋት ኮከብ ተጫኚ። ወደ ኋላ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Sa'aatii filannoo keessan keypad fayyadamuun galchaa. Lakkoofsa afur qofa. Fakkeenyaaf waaree booda 2:30 jechuu yoo barbaaddan 1 4 3 0 galchaa. Mirkaneessuuf # tuqi. Lakkoofsa dhumaa haquuf * tuqi. Duubatti deebi'uuf 9 tuqi.",
    ti: "ሰዓት ትመርጽኪ ብቁልፍ ሰሌዳ ኣእትዊ። ኣርባዕተ ኣሃዛት ጥራይ። ንኣብነት ድሕሪ ሰዓት 2:30 ንምግላጽ 1 4 3 0 ኣእትዊ። ንምርግጋጽ ሃሽ ጠውቒ። ናይ መወዳእታ ኣሃዚ ንምስራዝ ኮከብ ጠውቒ። ንድሕሪት ትሽዓተ ጠውቒ።",
    en: "Enter the time using the keypad. Four digits only. For example, for 2:30 in the afternoon, enter 1 4 3 0. Press hash to confirm. Press star to delete the last digit. Press 9 to go back.",
  },

  "confirm-specific": {
    am: "የመረጥሽው ሰዓት {time} ነው። ለማረጋገጥ አንድ ተጫኚ። ሌላ ሰዓት ለመምረጥ ሁለት ተጫኚ።",
    om: "Yeroon filatte {time} dha. Mirkaneessuuf 1 tuqi. Yeroo biraa filachuuf 2 tuqi.",
    ti: "ዝመረጽኪ ግዜ {time} እዩ። ንምርግጋጽ ሓደ ጠውቒ። ካልእ ግዜ ንምምራጽ ክልተ ጠውቒ።",
    en: "You chose {time}. Press 1 to confirm. Press 2 to choose another time.",
  },

  "contact-method": {
    am: "የመረጥሽው ሰዓት {time} ነው። በስልክ ጥሪ መገናኘት ይቻላል? ለስልክ ጥሪ አንድ ተጫኚ። ለSMS መልእክት ሁለት ተጫኚ። የክትትል መገናኛ ካልተፈለገ ሶስት ተጫኚ። ለመድገም ዜሮ፣ ወደ ኋላ ለመመለስ ዘጠኝ ተጫኚ። የድምጽ መልእክት አንተውም። የምንገናኘው በመረጥሽው መንገድና ሰዓት ብቻ ነው።",
    om: "Yeroon filatte {time} dha. Bilbila fayyadamuun si quunnamuu dandeessaa? Bilbilaaaf 1 tuqi. Ergaa SMSf 2 tuqi. Quunnamtii hordoffii yoo hin barbaadne 3 tuqi. Irra deebi'uuf 0, duubatti deebi'uuf 9 tuqi. Ergaa sagalee hin hambifnu. Yeroo fi mala filatte qofaan si quunnamna.",
    ti: "ዝመረጽኪ ግዜ {time} እዩ። ብተሌፎን ጻውዒት ክትራኸበኪ ይኽእል? ንተሌፎን ጻውዒት ሓደ ጠውቒ። ንመልእኽቲ SMS ክልተ ጠውቒ። ክትትል ርክብ እንተዘይደሊኺ ሰለስተ ጠውቒ። እንደገና ንምስማዕ ዜሮ፣ ንድሕሪት ንምምላስ ትሽዓተ ጠውቒ። ድምጺ መልእኽቲ ኣናስቕይን። ዝንራኸበሉ ብዝመረጽኪ መገድን ግዜን ጥራይ እዩ።",
    en: "You chose {time}. Is it safe to receive a phone call? Press 1 for a phone call. Press 2 for an SMS text message. Press 3 for no follow-up contact. Press 0 to repeat, press 9 to go back. We do not leave voicemail messages. We only contact you at the method and time you choose.",
  },

  summary: {
    am: "ወደ ለሷ አስተዳደር ቡድን የሚላከው ይህ ነው። ከIVR የመጣ {category} ድጋፍ ጥያቄ። የደረሰበት ቀንና ሰዓት። የመረጥሽው የመገናኛ መንገድ {method}። የመረጥሽው ሰዓት {time}። የድምጽ መልእክት አይፈቀድም። የለሷ አስተዳደር ሠራተኞች ከ{partner} ጋር ሊስተባብሩ ይችላሉ። ስምሽ፣ ስልክ ቁጥርሽ ወይም የሆነው ነገር አይቀመጥም። ለመቀጠል አንድ ተጫኚ። ወደ ኋላ ለመመለስ ዘጠኝ፣ ለመድገም ዜሮ ተጫኚ።",
    om: "Wanti gara gareen bulchaa Lesua ergamu kunna. Gaaffii deeggarsa {category} kan IVR irraa dhufe. Yeroo fi guyyaa fudhatame. Mala quunnamtii filatte {method}. Yeroo filatte {time}. Ergaan sagalee hin hayyamamu. Hojjettoonni bulchaa Lesua {partner} wajjin qindeessuu danda'u. Maqaan kee, lakkoofsi bilbilaa kee yookaan wanti ta'e hin galmeeffamu. Itti fufuuf 1 tuqi. Duubatti deebi'uuf 9, irra deebi'uuf 0 tuqi.",
    ti: "ናብ ጋንንታዊ ምሕደራ ለሷ ዝለኣኽ እዚ እዩ። ካብ IVR ዝመጸ {category} ደገፍ ሕቶ። ዝተቐበለሉ ዕለትን ግዜን። ዝመረጽኪ መገዲ ርክብ {method}። ዝመረጽኪ ግዜ {time}። ድምጺ መልእኽቲ ኣይፍቀድን። ሰራሕተኛታት ምሕደራ ለሷ ምስ {partner} ክሰማማዑ ይኽእሉ። ስምኪ፣ ቁጽሪ ተሌፎንኪ ወይ ዝኾነ ነገር ኣይቕመጥን። ንምቕጻል ሓደ ጠውቒ። ንድሕሪት ትሽዓተ፣ እንደገና ዜሮ ጠውቒ።",
    en: "Here is what will be sent to the Lesua admin team. A {category} support request from the IVR. The date and time it was received. Your chosen contact method, {method}. Your chosen contact time, {time}. Voicemail is not allowed. Lesua admin staff may coordinate with {partner}. No name, no phone number, and no description of what happened is collected. Press 1 to continue. Press 9 to go back, press 0 to repeat.",
  },

  consent: {
    am: "ጥያቄው ከመላኩ በፊት እባክሽ አረጋግጪ። የለሷ አስተዳደር ሠራተኞች ጥያቄውን ገምግመው ከ{partner} ጋር ሊገናኙ ይችላሉ፤ የሚያጋሩት የሰማሽውን መረጃ ብቻ ነው። አሁን አለመስማማት ትችያለሽ፣ በኋላም ማሰርዝ ትችያለሽ። ለመስማማትና ጥያቄውን ለመላክ አንድ ተጫኚ። ወደ ኋላ ተመልሰሽ ለማየት ሁለት ተጫኚ። ወደ ቀዳሚው እርምጃ ለመመለስ ዘጠኝ፣ ይህን ለመድገም ዜሮ ተጫኚ። ምንም ካልመረጥሽ ጥያቄ አይላክም።",
    om: "Erguu dura maaloo mirkaneessi. Hojjettoonni bulchaa Lesua gaaffii kee ilaalanii {partner} wajjin quunnamuu danda'u; wanti isaan qoodan odeeffannoo dhaggeeffatte qofa. Amma diduu dandeessa, boodaas haquu dandeessa. Walii galuu fi gaaffii erguuf 1 tuqi. Duubatti deebi'ii ilaaluuf 2 tuqi. Gara tarkaanfii duraatti deebi'uuf 9, irra deebi'uuf 0 tuqi. Yoo filannoo hin godhin gaaffiin hin ergamu.",
    ti: "ቅድሚ ሕቶኺ ምልኣኽ በጃኺ ኣረጋግጺ። ሰራሕተኛታት ምሕደራ ለሷ ሕቶኺ ገምጊሞም ምስ {partner} ክራኸቡ ይኽእሉ፤ ዝካፈልዎ ዝሰማዕኪዮ ሓበሬታ ጥራይ እዩ። ሕጂ ዘይምስማማዕ ትኽእሊ፣ ድሕሪኡውን ክትስርዚ ትኽእሊ። ንምስማማዕን ሕቶ ንምልኣኽን ሓደ ጠውቒ። ንድሕሪት ተመሊስኪ ንምርኣይ ክልተ ጠውቒ። ናብ ዝሓለፈ ስጉምቲ ትሽዓተ፣ እንደገና ዜሮ ጠውቒ። ዝኾነ እንተዘይመረጽኪ ሕቶ ኣይልኣኽን።",
    en: "Before we send this request, please confirm. Lesua admin staff will review it and may contact {partner}, sharing only the information you just heard. You can say no now, and you can cancel later. Press 1 to agree and submit the request. Press 2 to go back and review. Press 9 to return to the previous step, press 0 to hear this again. If you do not choose, no request will be sent.",
  },

  submitted: {
    am: "ጥያቄሽ ደርሷል። የማጣቀሻ ኮድሽ {ref} ነው። የግል ማረጋገጫ ቁልፍሽ {pin} ነው። እባክሽ ሁለቱንም አስቀምጪ። የጥያቄሽን ሂደት ለመከታተል ያስፈልጉሻል። ወደ ዋና ምርጫ ለመመለስ አንድ ተጫኚ። ጥሪውን ለማጠናቀቅ ሁለት ተጫኚ።",
    om: "Gaaffiin kee dhaqqabeera. Koodiin wabii kee {ref} dha. Koodiin mirkaneessaa dhuunfaa kee {pin} dha. Maaloo lamaanuu qabadhu. Adeemsa gaaffii kee ilaaluuf isaan barbaachisa. Menu guddaatti deebi'uuf 1 tuqi. Bilbila xumuruuf 2 tuqi.",
    ti: "ሕቶኺ በጺሑ። ኮድ መወከሲኺ {ref} እዩ። ናይ ውልቂ መረጋገጺ ኮድኺ {pin} እዩ። በጃኺ ክልቲኡ ኣቐምጺ። መስርሕ ሕቶኺ ንምክትታል የድልዩኺ። ናብ ቀንዲ መርሓጎ ንምምላስ ሓደ ጠውቒ። ጻውዒቱ ንምዝዛም ክልተ ጠውቒ።",
    en: "Your request has been received. Your reference code is {ref}. Your private verification access code is {pin}. Please keep both. You will need them to check your progress. Press 1 to return to the main menu. Press 2 to end the call.",
  },

  "no-contact": {
    am: "ስላልፈለግሽ ጥያቄ አንልክም። አጠቃላይ መረጃ ወይም የአደጋ ጊዜ ቁጥሮችን ማግኘት ትችያለሽ። መረጃ ለመስማት አንድ፣ የአደጋ ጊዜ ቁጥሮችን ለመስማት ሁለት፣ ወደ ዋና ምርጫ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Quunnamtii waan hin barbaanneef gaaffiin hin ergamu. Odeeffannoo waliigalaa yookaan lakkoofsa ariifachiisaa argachuu dandeessa. Odeeffannoo dhaggeeffachuuf 1, lakkoofsa ariifachiisaaf 2, menu guddaatti deebi'uuf 9 tuqi.",
    ti: "ርክብ ስለዘይደለኹስ ሕቶ ኣይልኣኽን። ሓፈሻዊ ሓበሬታ ወይ ናይ ህጹጽ ቁጽርታት ክትረክቢ ትኽእሊ። ሓበሬታ ንምስማዕ ሓደ፣ ናይ ህጹጽ ቁጽርታት ንምስማዕ ክልተ፣ ናብ ቀንዲ መርሓጎ ትሽዓተ ጠውቒ።",
    en: "Because you chose no contact, we will not send a support request. You can still hear general information or emergency contact numbers. Press 1 for information. Press 2 for emergency numbers. Press 9 to return to the main menu.",
  },

  "progress-ref": {
    am: "የጥያቄሽን ሂደት። ባለ ስድስት አሃዝ የማጣቀሻ ኮድሽን በቁልፍ ሰሌዳ አስገቢ፣ ከዚያ ሃሽ ተጫኚ። የመጨረሻውን አሃዝ ለማጥፋት ኮከብ ተጫኚ። ወደ ዋና ምርጫ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Adeemsa gaaffii keessan. Koodii wabii lakkoofsa ja'a keypad fayyadamuun galchaa, booda # tuqi. Lakkoofsa dhumaa haquuf * tuqi. Menu guddaatti deebi'uuf 9 tuqi.",
    ti: "መስርሕ ሕቶኺ። ኮድ መወከሲ ሽዱሽተ ኣሃዝ ብቁልፍ ሰሌዳ ኣእትዊ፣ ደሓር ሃሽ ጠውቒ። ናይ መወዳእታ ኣሃዚ ንምስራዝ ኮከብ ጠውቒ። ናብ ቀንዲ መርሓጎ ንምምላስ ትሽዓተ ጠውቒ።",
    en: "Request progress. Enter your six-digit reference code using the keypad, then press hash. Press star to delete the last digit. Press 9 to return to the main menu.",
  },

  "progress-access": {
    am: "አሁን ባለ አራት አሃዝ የግል መግቢያ ኮድሽን አስገቢ፣ ከዚያ ሃሽ ተጫኚ። ይህን የምንጠይቅሽ ጥያቄሽን አንቺ ብቻ እንድትሰሚ ነው። የመጨረሻውን አሃዝ ለማጥፋት ኮከብ፣ ወደ ኋላ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Amma koodii dhuunfaa lakkoofsa afur galchaa, booda # tuqi. Kana siin gaafanna akka isin qofti gaaffii keessan dhaggeeffattan. Lakkoofsa dhumaa haquuf *, duubatti deebi'uuf 9 tuqi.",
    ti: "ሕጂ ናይ ውልቂ መእተዊ ኮድ ኣርባዕተ ኣሃዝ ኣእትዊ፣ ደሓር ሃሽ ጠውቒ። እዚ ንሕቶኺ ንስኺ ጥራይ ክትሰምዒ ኢና ንሓትት። ናይ መወዳእታ ኣሃዚ ንምስራዝ ኮከብ፣ ንድሕሪት ንምምላስ ትሽዓተ ጠውቒ።",
    en: "Now enter your four-digit private access code, then press hash. We ask for it so that only you can hear your request. Press star to delete the last digit, press 9 to go back.",
  },

  "invalid-ref": {
    am: "የማጣቀሻ ኮዱ ስድስት አሃዝ መሆን አለበት። እባክሽ እንደገና ሞክሪ።",
    om: "Koodiin wabii lakkoofsa ja'a ta'uu qaba. Maaloo irra deebi'ii yaali.",
    ti: "ኮድ መወከሲ ሽዱሽተ ኣሃዝ ክኸውን ኣለዎ። በጃኺ እንደገና ፈትኒ።",
    en: "A reference code has six digits. Please try again.",
  },

  "invalid-access": {
    am: "የግል መግቢያ ኮዱ አራት አሃዝ መሆን አለበት። እባክሽ እንደገና ሞክሪ።",
    om: "Koodiin dhuunfaa lakkoofsa afur ta'uu qaba. Maaloo irra deebi'ii yaali.",
    ti: "ናይ ውልቂ ኮድ ኣርባዕተ ኣሃዝ ክኸውን ኣለዎ። በጃኺ እንደገና ፈትኒ።",
    en: "A private access code has four digits. Please try again.",
  },

  "code-error": {
    am: "ይቅርታ፣ ያስገባሽው የማጣቀሻ ኮድና የግል መግቢያ ኮድ አልተገናኘም። እንደገና ለመሞከር አንድ፣ ወደ ዋና ምርጫ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Dhiifama, koodiin wabii fi koodiin dhuunfaa galchite wal hin simu. Irra deebi'ii yaaluuf 1, menu guddaatti deebi'uuf 9 tuqi.",
    ti: "ይቕረታ፣ እቲ ዘእተኺዮ ኮድ መወከሲን ናይ ውልቂ ኮድን ኣይሰማማዕን። እንደገና ንምፍታን ሓደ፣ ናብ ቀንዲ መርሓጎ ንምምላስ ትሽዓተ ጠውቒ።",
    en: "Sorry, that reference code and private access code did not match. Press 1 to try again, press 9 to return to the main menu.",
  },

  "progress-mode": {
    am: "ማሻሻያው በምስጢር ወይም በዝርዝር ሊሰማ ይችላል። ሌላ ሰው እየሰማ ከሆነ፣ የሚነገረው ጥያቄሽ የደረሰበት ደረጃ ብቻ የሆነውን ምስጢራዊ ማሻሻያ ምረጪ። ለምስጢራዊ ማሻሻያ አንድ ተጫኚ። የመረጥሽው የመገናኛ መንገድና ሰዓትም እንዲነገር ለሚፈልጊ ዝርዝር ማሻሻያ ሁለት ተጫኚ።",
    om: "Guddinni kun iccitiin yookaan bal'inaan dhaggeeffamuu danda'a. Nama biraa dhaggeeffachaa yoo jiraate, iddoo gaaffiin kee irra jiru qofa himu filadhu. Iccitiif 1 tuqi. Mala fi yeroo quunnamtii filatte himuuf bal'inaaf 2 tuqi.",
    ti: "ማሓድሳት ብምስጢር ወይ ብዝርዝር ክስማዕ ይኽእል። ካልእ ሰብ እንተሰምዐ፣ እቲ ዝነገር ደረጃ ሕቶኺ ጥራይ ዝኾነ ምስጢራዊ ማሓድሳት ምረጺ። ንምስጢራዊ ሓደ ጠውቒ። ዝመረጽኪ መገዲ ርክብን ግዜን እውን ክንገር ንዝደልዩ ዝርዝር ማሓድሳት ክልተ ጠውቒ።",
    en: "This update can be discreet or detailed. If someone else might be listening, choose the discreet update: it says only where your request stands. Press 1 for the discreet update. Press 2 for the detailed update, which also says your chosen contact method and time.",
  },

  "progress-status": {
    am: "{status}። የመገናኛ መንገድን ሰዓትን ለመቀየር ሁለት፣ ጥያቄሽን ለመሰረዝ ሶስት፣ ወደ ዋና ምርጫ ለመመለስ ዘጠኝ፣ ይህን ለመድገም ዜሮ ተጫኚ።",
    om: "{status}. Mala fi yeroo quunnamtii jijjiiruuf 2, gaaffii kee haquuf 3, menu guddaatti deebi'uuf 9, irra deebi'uuf 0 tuqi.",
    ti: "{status}። መገዲ ርክብን ግዜን ንምቕያር ክልተ፣ ሕቶኺ ንምስራዝ ሰለስተ፣ ናብ ቀንዲ መርሓጎ ንምምላስ ትሽዓተ፣ እንደገና ዜሮ ጠውቒ።",
    en: "{status}. Press 2 to change when and how we contact you. Press 3 to withdraw this request. Press 9 to return to the main menu. Press 0 to hear this again.",
  },

  "progress-status-detail": {
    am: "{status}። በ{method}፣ {time} እንድንገናኝሽ መርጠሻል። የመገናኛ መንገድን ሰዓትን ለመቀየር ሁለት፣ ጥያቄሽን ለመሰረዝ ሶስት፣ ወደ ዋና ምርጫ ለመመለስ ዘጠኝ፣ ይህን ለመድገም ዜሮ ተጫኚ።",
    om: "{status}. {method}, {time} si quunnamuuf filatte. Mala fi yeroo quunnamtii jijjiiruuf 2, gaaffii haquuf 3, menu guddaatti deebi'uuf 9, irra deebi'uuf 0 tuqi.",
    ti: "{status}። ብ{method}፣ {time} ክንራኸበኪ መሪጽኪ። መገዲ ርክብን ግዜን ንምቕያር ክልተ፣ ሕቶኺ ንምስራዝ ሰለስተ፣ ናብ ቀንዲ መርሓጎ ንምምላስ ትሽዓተ፣ እንደገና ዜሮ ጠውቒ።",
    en: "{status}. You asked us to contact you by {method}, at {time}. Press 2 to change when and how we contact you. Press 3 to withdraw this request. Press 9 to return to the main menu. Press 0 to hear this again.",
  },

  "progress-status-none": {
    am: "{status}። ከለሷ ክትነጋገሪ አልመረጥሽም። የመገናኛ ምርጫ ለመቀየር ሁለት፣ ጥያቄሽን ለመሰረዝ ሶስት፣ ወደ ዋና ምርጫ ለመመለስ ዘጠኝ፣ ይህን ለመድገም ዜሮ ተጫኚ።",
    om: "{status}. Lesua akka si quunnamtu hin filanne. Filannoo quunnamtii jijjiiruuf 2, gaaffii haquuf 3, menu guddaatti deebi'uuf 9, irra deebi'uuf 0 tuqi.",
    ti: "{status}። ለሷ ክትራኸበኪ ኣይመረጽኪን። ምርጫ ርክብ ንምቕያር ክልተ፣ ሕቶኺ ንምስራዝ ሰለስተ፣ ናብ ቀንዲ መርሓጎ ንምምላስ ትሽዓተ፣ እንደገና ዜሮ ጠውቒ።",
    en: "{status}. You asked us not to follow up. Press 2 to change when and how we contact you. Press 3 to withdraw this request. Press 9 to return to the main menu. Press 0 to hear this again.",
  },

  "progress-updated": {
    am: "የመገናኛ ምርጫሽ ተቀይሯል። ከእንግዲህ በ{method}፣ {time} ብቻ እንገናኝሻለን። የድምጽ መልእክት አንተውም። የጥያቄሽን ሂደት እንደገና ለመስማት አንድ፣ ወደ ዋና ምርጫ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Filannoon quunnamtii kee jijjiirameera. Kana booda {method}, {time} qofaan si quunnamna. Ergaa sagalee hin hambifnu. Adeemsa gaaffii kee ammas dhaggeeffachuuf 1, menu guddaatti deebi'uuf 9 tuqi.",
    ti: "ምርጫ ርክብኪ ተቐይሩ። ካብ ሕጂ ብ{method}፣ {time} ጥራይ ኢና ንራኸበኪ። ድምጺ መልእኽቲ ኣናስቕይን። መስርሕ ሕቶኺ እንደገና ንምስማዕ ሓደ፣ ናብ ቀንዲ መርሓጎ ንምምላስ ትሽዓተ ጠውቒ።",
    en: "Your contact preference has been updated. From now on we will only contact you by {method}, at {time}. No voicemail will be left. Press 1 to hear your request progress again. Press 9 to return to the main menu.",
  },

  "withdraw-confirm": {
    am: "ጥያቄውን ማሰረዝ ከለሷ ጋር ያለውን ትስስር በሙሉ ያቆማል። በማንኛውም ጊዜ አዲስ ጥያቄ ማቅረብ ትችያለሽ። ጥያቄውን ለማሰረዝ አንድ፣ ለመያዝ ሁለት፣ ወደ ኋላ ለመመለስ ዘጠኝ ተጫኚ።",
    om: "Gaaffii haquun quunnamtii Lesua guutuu addaan kuta. Yeroo barbaaddan gaaffii haaraa galchuu dandeessa. Haquuf 1, qabachuuf 2, duubatti deebi'uuf 9 tuqi.",
    ti: "ሕቶ ምስራዝ ምስ ለሷ ዘሎ ርክብ ብምሉኡ የቋርጽ። ኣብ ዝኾነ ግዜ ሓድሽ ሕቶ ኣቅርቢ ትኽእሊ። ሕቶ ንምስራዝ ሓደ፣ ንምሓዝ ክልተ፣ ንድሕሪት ንምምላስ ትሽዓተ ጠውቒ።",
    en: "Withdrawing stops all contact from Lesua about this request. You can make a new request at any time. Press 1 to withdraw the request. Press 2 to keep it. Press 9 to go back.",
  },

  withdrawn: {
    am: "ጥያቄሽ ተሰርዟል። ከእንግዲህ ለሷ ስለዚህ ጥያቄ አትገናኝም። የአደጋ ጊዜ ቁጥሮች አሁንም በመረጃ ምርጫ ይገኛሉ። ወደ ዋና ምርጫ ለመመለስ አንድ፣ ጥሪውን ለማጠናቀቅ ሁለት ተጫኚ።",
    om: "Gaaffiin kee haqameera. Lesua kana booda gaaffii kana irratti hin quunnamtu. Lakkoofsi ariifachiisaa amma illee menu odeeffannoo keessa jira. Menu guddaatti deebi'uuf 1, bilbila xumuruuf 2 tuqi.",
    ti: "ሕቶኺ ተሰሪዙ። ለሷ ካብ ሕጂ ብዛዕባ እዚ ሕቶ ኣይትራኸብን። ናይ ህጹጽ ቁጽርታት ግና ኣብ መርሓጎ ሓበሬታ አለዉ። ናብ ቀንዲ መርሓጎ ንምምላስ ሓደ፣ ጻውዒቱ ንምዝዛም ክልተ ጠውቒ።",
    en: "Your request has been withdrawn. Lesua will not contact you about it. Emergency numbers are still available in the information menu. Press 1 to return to the main menu. Press 2 to end the call.",
  },
};

export const LABELS = {
  chooseLanguage: { am: "ቋንቋ ምረጪ", om: "Afaan filadhu", ti: "ቋንቋ ምረጺ", en: "Choose language" },
  emergency: {
    am: "የአደጋ ጊዜ እርዳታ",
    om: "Gargaarsa ariifachiisaa",
    ti: "ህጹጽ ሓገዝ",
    en: "Emergency help",
  },
  medical: { am: "የሕክምና ድጋፍ", om: "Deeggarsa fayyaa", ti: "ሕክምናዊ ደገፍ", en: "Medical support" },
  legal: { am: "የሕግ ድጋፍ", om: "Deeggarsa seeraa", ti: "ሕጋዊ ደገፍ", en: "Legal support" },
  psychological: {
    am: "የስነ-ልቦና ድጋፍ",
    om: "Deeggarsa sammuu",
    ti: "ስነ-ልቦናዊ ደገፍ",
    en: "Psychological support",
  },
  progress: {
    am: "የጥያቄዬ ሂደት",
    om: "Adeemsa gaaffii koo",
    ti: "መስርሕ ሕቶይ",
    en: "My request progress",
  },
  info: { am: "መረጃ", om: "Odeeffannoo", ti: "ሓበሬታ", en: "Information" },
  repeatMenu: { am: "ምርጫውን ድገም", om: "Menu irra deebi'i", ti: "መርሓጎ ድገም", en: "Repeat the menu" },
  infoMenu: {
    am: "የመረጃ ምርጫ",
    om: "Menu odeeffannoo",
    ti: "መርሓጎ ሓበሬታ",
    en: "Information menu",
  },
  mainMenu: { am: "ዋና ምርጫ", om: "Menu guddaa", ti: "ቀንዲ መርሓጎ", en: "Main menu" },
  back: { am: "ተመለስ", om: "Deebi'i", ti: "ተመለስ", en: "Back" },
  repeat: { am: "ድገም", om: "Irra deebi'i", ti: "ድገም", en: "Repeat" },
  emergencyNumbers: {
    am: "የአደጋ ጊዜ ቁጥሮች",
    om: "Lakkoofsota ariifachiisaa",
    ti: "ናይ ህጹጽ ቁጽርታት",
    en: "Emergency numbers",
  },
  numbersOnly: {
    am: "ቁጥሮች ብቻ · IVR ማንንም አይልክም",
    om: "Lakkoofsota qofa · IVR nama hin ergu",
    ti: "ቁጽርታት ጥራይ · IVR ሰብ ኣይልእኽን",
    en: "Numbers only · the IVR does not dispatch anyone",
  },
  police: { am: "ፖሊስ", om: "Poolisii", ti: "ፖሊስ", en: "Police" },
  ambulance: {
    am: "የኢትዮጵያ ቀይ መስቀል አምቡላንስ",
    om: "Ambuulaansii Dachaa Diimaan Itoophiyaa",
    ti: "ናይ ኢትዮጵያ ቀያሕ መስቀል ኣምቡላንስ",
    en: "Ethiopian Red Cross ambulance",
  },
  gbvLine: {
    am: "የስርዓተ-ጾታ ጥቃት መስመር",
    om: "Bilbila miidhaa saalaa",
    ti: "ናይ ጾታዊ ጥቃት መስመር",
    en: "GBV hotline",
  },
  traffickingLine: {
    am: "የሰዎች ዝውውር ማስጠንቀቂያ መስመር",
    om: "Bilbila akeekkachiisa nama daddararuu",
    ti: "ናይ ሰብ ዝውውር መስመር",
    en: "Anti-trafficking hotline",
  },
  categoryMedical: { am: "የሕክምና", om: "fayyaa", ti: "ሕክምናዊ", en: "medical" },
  categoryLegal: { am: "የሕግ", om: "seeraa", ti: "ሕጋዊ", en: "legal" },
  categoryPsychological: {
    am: "የስነ-ልቦና",
    om: "sammuu",
    ti: "ስነ-ልቦናዊ",
    en: "psychological",
  },
  partnerMedical: {
    am: "ሆስፒታል ወይም ብቁ የጤና ተቋም",
    om: "hospitaala yookaan dhaabbata fayyaa ɗaɗamaa",
    ti: "ሆስፒታል ወይንስ ብቁዕ የጤና ትካል",
    en: "a hospital or qualified health facility",
  },
  partnerLegal: {
    am: "የሕግ እርዳታ ሰጪ",
    om: "dhaabbata gargaarsa seeraa",
    ti: "የሕጊ ሓገዝ ወሃቢ",
    en: "a legal aid provider",
  },
  partnerPsychological: {
    am: "ብቁ የስነ-ልቦና ድጋፍ ሰጪ",
    om: "dhaabbata deeggarsa sammuu ɗaɗamaa",
    ti: "ብቁዕ ናይ ስነ-ልቦና ደገፍ ወሃቢ",
    en: "a qualified psychological support provider",
  },
  morningTime: {
    am: "ጠዋት፣ ከ6 ሰዓት እስከ 12 ሰዓት",
    om: "ganama, sa'aatii 6 hanga 12",
    ti: "ቅድሚ ሰዓት፣ ካብ 6 ክሳብ 12",
    en: "morning, 6 AM to 12 PM",
  },
  afternoonTime: {
    am: "ከሰዓት በኋላ፣ ከ12 ሰዓት እስከ 6 ሰዓት",
    om: "waaree booda, sa'aatii 12 hanga 18",
    ti: "ድሕሪ ሰዓት፣ ካብ 12 ክሳብ 6",
    en: "afternoon, 12 PM to 6 PM",
  },
  eveningTime: {
    am: "ምሽት፣ ከ6 ሰዓት እስከ 10 ሰዓት",
    om: "galgala, sa'aatii 18 hanga 22",
    ti: "ምሽት፣ ካብ 6 ክሳብ 10",
    en: "evening, 6 PM to 10 PM",
  },
  specificTimeLabel: {
    am: "የመረጥሽው ልዩ ሰዓት",
    om: "sa'aatii adda ta'e",
    ti: "ብሕሉፍ ዝመረጽኪ ሰዓት",
    en: "a specific time",
  },
  noCalls: { am: "ያለ ጥሪ", om: "bilbila hin", ti: "ብዘይ ጻውዒት", en: "no calls" },
  callMethod: { am: "የስልክ ጥሪ", om: "bilbila", ti: "ተሌፎን ጻውዒት", en: "phone call" },
  smsMethod: { am: "የSMS መልእክት", om: "ergaa SMS", ti: "መልእኽቲ SMS", en: "SMS text message" },
  noMethod: {
    am: "የክትትል መገናኛ የለም",
    om: "quunnamtii hordoffii hin",
    ti: "ናይ ክትትል ርክብ የለን",
    en: "no follow-up contact",
  },
  yes: { am: "አዎ", om: "Eeyyee", ti: "እወ", en: "Yes" },
  no: { am: "አይ", om: "Lakki", ti: "ኣይኮነን", en: "No" },
  agree: {
    am: "ተስማምቼ አስገባ",
    om: "Walii galee ergi",
    ti: "ተሰማሚዐ ኣእቱ",
    en: "Agree and submit",
  },
  review: {
    am: "ተመልሼ አይቼ",
    om: "Deebi'ii ilaali",
    ti: "ተመሊሰ ተመልከት",
    en: "Go back and review",
  },
  continueLabel: { am: "ቀጥል", om: "Itti fufi", ti: "ቀጽል", en: "Continue" },
  confirmTime: { am: "አረጋግጥ", om: "Mirkaneessi", ti: "ኣረጋግጽ", en: "Confirm" },
  deleteDigit: {
    am: "የመጨረሻውን አጥፋ",
    om: "Lakkoofsa dhumaa haqi",
    ti: "መወዳእታ ኣሃዚ ስራዝ",
    en: "Delete last digit",
  },
  changeTime: {
    am: "ሌላ ሰዓት ምረጥ",
    om: "Yeroo biraa filadhu",
    ti: "ካልእ ግዜ ምረጽ",
    en: "Choose another time",
  },
  requestSummary: {
    am: "የጥያቄ ማጠቃለያ",
    om: "Cuunfaa gaaffii",
    ti: "ጽማቕ ሕቶ",
    en: "Request summary",
  },
  noVoicemail: {
    am: "የድምጽ መልእክት የለም",
    om: "Ergaa sagalee hin",
    ti: "ድምጺ መልእክቲ የለን",
    en: "No voicemail",
  },
  referenceCode: {
    am: "የማጣቀሻ ኮድ",
    om: "Koodii wabii",
    ti: "ኮድ መወከሲ",
    en: "Reference code",
  },
  accessCode: {
    am: "የግል መግቢያ ኮድ",
    om: "Koodii dhuunfaa",
    ti: "ናይ ውልቂ ኮድ",
    en: "Private access code",
  },
  endCall: { am: "ጥሪውን አቁም", om: "Bilbila dhaabi", ti: "ጻውዒት ጠፍእ", en: "End the call" },
  categoryLabel: { am: "ምድብ", om: "Ramaddii", ti: "ምድብ", en: "Category" },
  contactMethodLabel: {
    am: "የመገናኛ መንገድ",
    om: "Mala quunnamtii",
    ti: "መገዲ ርክብ",
    en: "Contact method",
  },
  contactTimeLabel: {
    am: "የመገናኛ ሰዓት",
    om: "Yeroo quunnamtii",
    ti: "ግዜ ርክብ",
    en: "Contact time",
  },
  partnerCoordination: {
    am: "የአጋር ትብብር",
    om: "Qindeessaa partner",
    ti: "ምስ ኣጋር ምትሕብባር",
    en: "Partner coordination",
  },
  progressTitle: {
    am: "የጥያቄ ሂደት",
    om: "Adeemsa gaaffii",
    ti: "መስርሕ ሕቶ",
    en: "Request progress",
  },
  discreetUpdate: {
    am: "ምስጢራዊ ማሻሻያ",
    om: "Guddina iccitii",
    ti: "ምስጢራዊ ማሓድሳት",
    en: "Discreet update",
  },
  detailedUpdate: {
    am: "ዝርዝር ማሻሻያ",
    om: "Guddina bal'inaa",
    ti: "ዝርዝር ማሓድሳት",
    en: "Detailed update",
  },
  changeContact: {
    am: "የመገናኛ ምርጫ ቀይር",
    om: "Filannoo quunnamtii jijjiiri",
    ti: "ምርጫ ርክብ ቀይር",
    en: "Change contact preference",
  },
  withdrawRequest: {
    am: "ጥያቄውን አስወግድ",
    om: "Gaaffii haqi",
    ti: "ሕቶ ኣስወግድ",
    en: "Withdraw request",
  },
  keepRequest: {
    am: "ጥያቄውን አቆይ",
    om: "Gaaffii qabi",
    ti: "ሕቶ ሓዝ",
    en: "Keep the request",
  },
  retry: { am: "እንደገና ሞክር", om: "Irra deebi'ii yaali", ti: "እንደገና ፈትን", en: "Try again" },
  statusReceived: {
    am: "ጥያቄሽ ደርሶናል",
    om: "Gaaffiin kee nu bira ga'eera",
    ti: "ሕቶኺ በጺሑና",
    en: "We have received your request",
  },
  statusUnderReview: {
    am: "ቡድናችን አሁን ጥያቄውን እየገመገመው ነው",
    om: "Gareen keenya amma gaaffii kee ilaalaa jira",
    ti: "ጋንንታዊ ጋን ሕጂ ሕቶኺ ይገምግሞ ኣሎ",
    en: "Our team is reviewing your request now",
  },
  statusPartnerContacted: {
    am: "ከአጋር ድርጅት ጋር ተገናኝተናል",
    om: "Dhaabbata hiriyaa wajjin quunnamneerra",
    ti: "ምስ ሻርክ ትካል ተራኺብና",
    en: "We have contacted a partner organisation",
  },
  statusAccepted: {
    am: "አጋሩ ጥያቄውን ተቀብሏል",
    om: "Dhaabbatni hiriyaa gaaffii kee fudhateera",
    ti: "ሻርክ ትካል ሕቶኺ ተቀቢሉ",
    en: "A partner organisation has accepted your request",
  },
  statusCoordinating: {
    am: "አሁን ከአጋሩ ጋር እያስተባበርን ነው",
    om: "Amma dhaabbata hiriyaa wajjin qindeessaa jirra",
    ti: "ሕጂ ምስ ሻርክ ትካል ንሰማማዕ ኣለና",
    en: "We are coordinating with the partner now",
  },
  statusCompleted: {
    am: "ጥያቄው ተጠናቋል",
    om: "Gaaffiin kee xumurameera",
    ti: "ሕቶኺ ተወዲኡ",
    en: "Your request has been completed",
  },
  statusCancelled: {
    am: "ጥያቄው ተሰርዟል",
    om: "Gaaffiin kee haqameera",
    ti: "ሕቶኺ ተሰሪዙ",
    en: "Your request has been withdrawn",
  },
};

export const TOPICS = [
  {
    key: "gbv",
    title: {
      am: "ስርዓተ-ጾታዊ ጥቃትን መረዳት",
      om: "Miidhaa saalaa hubachuu",
      ti: "ጾታዊ ጥቃት ምርዳእ",
      en: "Understanding gender based violence",
    },
    body: {
      am: "ጥቃት በአካል ብቻ አይደለም። ማስፈራሪያ፣ ገንዘብን ወይም እንቅስቃሴን መቆጣጠር፣ በኃይል የግብር ስጋትና ከቤተሰብ መለየትም ጥቃት ናቸው። ጥፋቱ በፍጹም የአንቺ አይደለም።",
      om: "Miidhaan qaamaan qofa hin raawwatamu. Akeekkachiisa, maallaqaa yookaan sochii to'achuu, kaka'umsaan saalqunnamtii fi maatii irraa adda baasuu hundi miidhaa dha. Dogoggorri gonkumaa kee miti.",
      ti: "ጥቃት ብኣካል ጥራይ ኣይኮነን። መስፈራረሪ፣ ገንዘብን ምንቅስቓስን ምቍጽጻር፣ ብሓይሊ ጾታዊ ርክብን ካብ ስድራቤት ምፍላይን ኩሉ ጥቃት እዩ። ጌጋኡ ፈጺሙ ናትኪ ኣይኮነን።",
      en: "Violence is not only physical. Threats, controlling money or movement, forced sex and isolating you from family are also violence. It is never your fault.",
    },
  },
  {
    key: "rights",
    title: {
      am: "መብቶችና የድጋፍ አማራጮች",
      om: "Mirgaa fi filannoo deeggarsaa",
      ti: "መሰላትን ኣማራጫት ደገፍን",
      en: "Rights and support options",
    },
    body: {
      am: "ምንም ሳታሳውቂ እርዳታ መጠየቅ ትችያለሽ። የሕክምና፣ የሕግና የስነ-ልቦና ድጋፍ ለየብቻ መጠየቅ ትችያለሽ፤ ስምሽንም መንገር አያስፈልግሽም።",
      om: "Waan tokkollee oduu hin kennine gargaarsa gaafachuu dandeessa. Deeggarsa fayyaa, seeraa fi sammuu adda addaan gaafachuu dandeessa; maqaa kees kennuu hin qabdu.",
      ti: "ዋላ ሓደ ነገር ሳተሓትቲ ሓገዝ ክትሓቲ ትኽእሊ። ሕክምናዊ፣ ሕጋዊን ስነ-ልቦናውን ደገፍ ተናጺልኪ ክትሓቲ ትኽእሊ፤ ስምኪ ክትነግሪ ኣየድልየኪን።",
      en: "You can ask for help without reporting anything. Medical, legal and psychological support can be requested separately, and you never have to give your name.",
    },
  },
  {
    key: "medical",
    title: {
      am: "የሕክምና እርዳታ ማግኘት",
      om: "Gargaarsa fayyaa argachuu",
      ti: "ሕክምናዊ ሓገዝ ምርካብ",
      en: "Getting medical help",
    },
    body: {
      am: "ከጥቃት በኋላ፣ በተለይ በመጀመሪያዎቹ 72 ሰዓታት ውስጥ፣ የሕክምና እንክብካቤ መፈለግ ትችያለሽ። ሆስፒታል የአደጋ ጊዜ እንክብካቤ ሊከልክልሽ አይችልም፤ በግላዊነት እንድትመረመሪና ሴት የጤና ሠራተኛ እንድትጠይቂ ትችያለሽ።",
      om: "Miidhaa booda, keessattuu sa'aatii 72 jalqabaa keessatti, gargaarsa fayyaa barbaaduu dandeessa. Hospitaalli gargaarsa ariifachiisaa diduu hin danda'u; dhuunfaan qoratamuu fi hojjettuu fayyaa dubartii gaafachuu dandeessa.",
      ti: "ድሕሪ ጥቃት፣ ብፍላይ ኣብ ዝመጀመርት 72 ሰዓታት፣ ሕክምናዊ ክንክን ክትደልዪ ትኽእሊ። ሆስፒታል ናይ ህጹጽ ክንክን ክኽልክለኪ ኣይኽእልን፤ ብብሕትውነት ክትምርመሪን ሰበይቲ ሰራሕተኛ ጥዕና ክትሓቲን ትኽእሊ።",
      en: "After an assault you can seek medical care, including within the first 72 hours. A hospital cannot refuse emergency care, and you can ask to be examined privately by a female health worker.",
    },
  },
  {
    key: "legal",
    title: { am: "የሕግ ድጋፍ", om: "Deeggarsa seeraa", ti: "ሕጋዊ ደገፍ", en: "Legal support" },
    body: {
      am: "ጥቃትን ለፖሊስ ማሳወቅ ትችያለሽ፤ አብሮሽ የሚሄድ ሰውም ማምጣትና ሴት መኮንን መጠየቅ ትችያለሽ። ጠበቃ ለመክፈል ለማይችሉ ሰዎች ነጻ የሕግ እርዳታ አለ።",
      om: "Miidhaa poolisiif oduu kennuu dandeessa; nama tokko wajjin fudhachuu fi ofiisera dubartii gaafachuu dandeessa. Namoota abbaa seeraaf kaffaluu hin dandeenyeef gargaarsi seeraa bilisaa jira.",
      ti: "ጥቃት ንፖሊስ ክትሓትቲ ትኽእሊ፤ ምሳኺ ዝኸይድ ሰብ ከተምጽኢን ሰበይቲ መኮንን ክትሓቲን ትኽእሊ። ንጠበቓ ክኽፈሉ ዘይኽእሉ ሰባት ናጻ ሕጋዊ ሓገዝ አሎ።",
      en: "You can report violence to the police, bring someone with you, and ask for a female officer. Free legal aid exists for people who cannot pay for a lawyer.",
    },
  },
  {
    key: "emotional",
    title: {
      am: "የስነ-ልቦና ድጋፍ",
      om: "Deeggarsa sammuu",
      ti: "ስነ-ልቦናዊ ደገፍ",
      en: "Emotional and psychological support",
    },
    body: {
      am: "የስነ-ልቦና ድጋፍ ለመጠየቅ ሁሉንም ነገር መንገር አያስፈልግሽም። ከሠለጠነ አማካሪ ጋር መነጋገር ፍርሃትን፣ የእንቅልፍ ችግርንና ብቻሽ የመሆን ስሜትን ሊያግዝ ይችላል።",
      om: "Deeggarsa sammuu gaafachuuf waan hunda ibsuu hin qabdu. Gorsaa leenjifamaa wajjin haasa'uun sodaa, rakkoo hirribaa fi kophaa ta'uu irratti si gargaaruu danda'a.",
      ti: "ስነ-ልቦናዊ ደገፍ ንምሓታት ኩሉ ነገር ክትነግሪ ኣየድልየኪን። ምስ ስልጠና ዝረኸበ ኣማካሪ ምዝራብ ፍርሒ፣ ጸገም ዕረፍቲን በይንኺ ምዃን ስምዒትን ክሕግዝ ይኽእል።",
      en: "You do not have to explain everything to ask for emotional support. Talking to a trained counsellor can help with fear, sleep problems and feeling alone.",
    },
  },
  {
    key: "safety",
    title: {
      am: "የግል ደህንነት እቅድ",
      om: "Karoora nagaa dhuunfaa",
      ti: "ናይ ውልቂ ድሕነት መደብ",
      en: "Personal safety planning",
    },
    body: {
      am: "ስለ ደህንነቱ የተጠበቀ ቦታ፣ ደህንነቱ የተጠበቀ ሰውና ልትጠቀሚበት ምስጢራዊ ቃል አስቢ። አስፈላጊ ሰነዶችንና የተወሰነ ገንዘብን ከምትታመኚ ሰው ጋር አስቀምጪ፤ ጥቃት ሊፈጽም የሚችልን ሰው አትገጥሚ።",
      om: "Bakka nagaa, nama nagaa fi jecha icciitii fayyadamuu dandeessu yaadi. Sanadoota barbaachisoo fi maallaqa muraasa nama amanamu biratti kaa'i; nama miidhaa raawwachuu danda'u fuul dursee hin dhaqu.",
      ti: "ብዛዕባ ውሑስ ቦታ፣ ውሑስ ሰብን ክትጥቀሚሉ ትኽእሊ ምስጢራዊ ቃልን ሕሰቢ። ኣገደስቲ ሰነዳትን ቁሩብ ገንዘብን ኣብ እትትኣመኒዮ ሰብ ኣቐምጺ፤ ጥቃት ክፍጽም ዝኽእል ሰብ ኣይትገጽፊ።",
      en: "Think about a safe place, a safe person and a code word. Keep documents and some money with someone you trust, and do not confront someone who may be violent.",
    },
  },
  {
    key: "process",
    title: {
      am: "ለሷ ጥያቄንና ፈቃድን እንዴት እንደሚያስተናግድ",
      om: "Lesua gaaffii fi hayyama akkamitti hojjatu",
      ti: "ለሷ ሕቶን ፍቓድን ከመይ ከም ዝሕብስ",
      en: "How Lesua handles requests and consent",
    },
    body: {
      am: "ጥያቄ ስታስገቢ፣ የለሷ አስተዳደር ሠራተኞች አጣርተው ከአጋር የሚገናኙት አንቺ ከፈቀድሽ በኋላ ብቻ ነው። በመረጥሽው ሰዓትና መንገድ ብቻ ያገኙሻል፤ ፈቃድሽንም በማንኛውም ጊዜ ማንሳት ትችያለሽ።",
      om: "Yeroo gaaffii galchitu, hojjettoonni bulchaa Lesua isa ilaalanii eeyyama kee booda qofa partner wajjin qindeessu. Yeroo fi mala filatte qofaan si quunnamu; hayyama kees yeroo barbaaddan haquu dandeessa.",
      ti: "ሕቶ እንተኣእተኺ፣ ሰራሕተኛታት ምሕደራ ለሷ ገምጊሞም ምስ ኣጋር ዝራኸቡ ደሓር ጥራይ እዩ። በቲ ዝመረጽኪ ግዜን መገድን ጥራይ ይራኸቡኪ፤ ፍቓድኪ ኣብ ዝኾነ ግዜ ክትእልዪ ትኽእሊ።",
      en: "When you submit a request, Lesua admin staff review it and coordinate with a partner only after you consent. They contact you only at your chosen time and method, and you can withdraw permission at any time.",
    },
  },
];

export function promptText(key, lang, vars = {}) {
  const entry = PROMPTS[key];
  if (!entry) return "";
  const text = entry[lang] || entry.en || "";
  return text.replace(/\{(\w+)\}/g, (_, name) => (vars[name] == null ? "" : String(vars[name])));
}

export function label(key, lang) {
  const entry = LABELS[key];
  if (!entry) return "";
  return entry[lang] || entry.en || "";
}

/** 24-hour value for non-English voices, 12-hour with AM/PM for English. */
export function formatTime(value, lang) {
  const parts = String(value || "").split(":").map(Number);
  const h = parts[0];
  const m = parts[1];
  if (!Number.isFinite(h) || !Number.isFinite(m)) return String(value || "");
  if (lang !== "en") return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const suffix = h < 12 ? "AM" : "PM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}
