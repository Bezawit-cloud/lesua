Leswa IVR — recorded voice prompts
==================================

Put prompt recordings in this folder. Callers never install anything:
a real IVR plays these files down the phone line, and a buttoned phone
needs nothing but the keypad.

File name
---------
  audio/<language>/<prompt>.mp3

Languages
---------
  am  = Amharic (default)
  om  = Afaan Oromoo
  ti  = Tigrinya
  en  = English

Prompts in this build
---------------------
  welcome        language menu and welcome message
  menu           main menu (options 1-7, plus 9 back and 0 repeat)
  emergency      emergency numbers, read slowly
  info-menu      information menu (options 1-7)
  info-gbv       understanding gender based violence
  info-rights    rights and support options
  info-medical   getting medical help
  info-legal     legal support
  info-emotional emotional and psychological support
  info-safety    personal safety planning
  info-process   how Leswa handles requests and consent
  support-intro-medical        confirm the medical category and ask for contact
  support-intro-legal          confirm the legal category and ask for contact
  support-intro-psychological  confirm the psychological category and ask for contact
  contact-time   choose a safe time for contact
  specific-time  enter a specific time on the keypad
  confirm-specific  repeat the chosen time and ask to confirm
  contact-method choose phone call, SMS or no follow-up
  summary        explain what will be sent to the admin team
  consent        ask for consent before submitting
  submitted      confirmation and reference code (see note below)
  no-contact     caller chose no contact, offer information or numbers
  progress-ref   enter the reference code to check progress
  progress-access  enter the private access code
  progress-mode  choose a discreet or detailed update
  progress-status  request status and what can be changed
  progress-status-detail  status plus chosen contact method and time
  progress-status-none  status when the caller asked for no follow-up
  progress-updated  contact preference changed
  withdraw-confirm  confirm withdrawing the request
  withdrawn      request withdrawn, contact has stopped
  invalid-ref    reference code was not six digits
  invalid-access private access code was not four digits
  code-error     reference and access codes did not match
  unavailable    option not available yet
  invalid        key not used in this menu
  invalid-time   the entered time was not understood

Examples
--------
  public/audio/am/menu.mp3
  public/audio/en/emergency.mp3
  public/audio/ti/info-medical.mp3

Note: info-* files include the closing "press 9 to return" line, so record
the whole topic prompt as one file.

Dynamic prompts (confirm-specific, submitted, summary with a reference code)
carry caller data, so a single recording cannot contain them. Record the
fixed sentences, and add digit clips (number-0 ... number-9) plus a short
"reference code is" clip; the player will stitch them in a later step. Until
then, those prompts appear as text and use the demo voice when it is
available.

Generating the free recordings
-------------------------------
scripts/generate-audio.mjs writes the fixed prompts above.

  node scripts/generate-audio.mjs             all static prompts
  node scripts/generate-audio.mjs --lang=am    one language
  node scripts/generate-audio.mjs --force      overwrite existing files

Amharic uses edge-tts (free, no account):  pip install edge-tts
Afaan Oromoo and Tigrinya use Addis AI, whose free signup credit covers
this catalogue:  pip install addisai  then set ADDIS_API_KEY.  Prompts that
still contain {placeholders} are skipped until fixed clips are stitched with
digit segments.

How playback works
------------------
1. If the recorded file exists, it is played — exactly like a real IVR.
2. If it is missing, the prompt is shown as text (captions), so the flow
   still works with no audio at all.
3. In this browser demo only, a stand-in demo voice may read the text
   when no recording exists. It is a convenience, never a requirement,
   and callers are never asked to install a voice.

Reload the page after adding files so the availability check runs again.

Recommended recording
---------------------
Mono, 16 kHz, MP3, calm and slow speech. Read keypad numbers as single
digits ("press nine") and leave a short pause between menu items. The
emergency prompt should be read more slowly than the rest.

Dynamic prompts (reference codes, contact times, status updates) will be
composed from fixed clips plus recorded number segments, so keep each
fixed sentence as its own file when those prompts are added.
