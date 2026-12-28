# wiz.css

![wiz.css Phonebook](phonebookSS.png)

## We have ported TouchWiz for the Web!

And we are giving the full framework, along with the original textures, out for you, so you can make authentic "old smartphone" UI apps for your own projects!

The version of TouchWiz that we have based our design off from was the version 1.5, which is quite old but it fits the "Frutiger" aero late 2000s aesthetic very well.

- [Check out the documentation!](https://cbladeofficial.github.io/wiz.css/docs.html)
- [Or Browse the Textures we used!](https://cbladeofficial.github.io/wiz.css/textures.html)

<hr>

## Check out some of our demos on how we use this thing...

- [Calculator](https://cbladeofficial.github.io/wiz.css/apps/calculator.html)
- [Music player](https://cbladeofficial.github.io/wiz.css/apps/music.html)
- [And many more designs!](https://cbladeofficial.github.io/wiz.css/dist/index.html)

<hr>

## How to get started using this framework...

If you use this locally after cloning the files, you can use it in this manner!

```html
<link rel="stylesheet" href="./dist/wiz.css" />
<script src="./dist/wiz.js"></script>
```

Or, if you decide to use it with the CDN...

```html
<link
  rel="stylesheet"
  href="[https://cdn.jsdelivr.net/gh/cbladeofficial/wiz.css@main/dist/wiz.css](https://cdn.jsdelivr.net/gh/cbladeofficial/wiz.css@main/dist/wiz.css)"
/>
<script src="[https://cdn.jsdelivr.net/gh/cbladeofficial/wiz.css@main/dist/wiz.js](https://cdn.jsdelivr.net/gh/cbladeofficial/wiz.css@main/dist/wiz.js)"></script>
```

And this is for getting started with a basic app layout! ([Preview](https://cbladeofficial.github.io/wiz.css/sample.html))

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>wiz.css App</title>
    <link rel="stylesheet" href="./dist/wiz.css" />
  </head>
  <body bgcolor="black">
    <div class="tw-container tw-green-theme" id="myApp">
      <!-- Status Bar -->
      <div class="tw-status-bar">
        <div class="tw-sb-left-icons">
          <img
            src="./dist/assets/sb-icons/ind_sig_6.png"
            class="tw-sb-icon"
            alt=""
          />
          <img
            src="./dist/assets/sb-icons/ind_edge.png"
            class="tw-sb-icon"
            alt=""
          />
        </div>
        <div class="tw-sb-right-icons">
          <img
            src="./dist/assets/sb-icons/ind_sim.png"
            class="tw-sb-icon"
            alt=""
          />
          <img
            src="./dist/assets/sb-icons/ind_bat_5.png"
            class="tw-sb-icon"
            alt=""
          />
          <div class="tw-sb-value-box tw-sb-yellow">05:22</div>
        </div>
      </div>

      <!-- View -->
      <div class="tw-view">
        <!-- Title Bar -->
        <div class="tw-title-bar">
          <span>My App</span>
        </div>

        <!-- Body -->
        <div class="tw-body">
          <ul class="tw-list">
            <li class="tw-list-item">Hello TouchWiz!</li>
            <li class="tw-list-item">Second item</li>
          </ul>
        </div>

        <!-- Soft Bar -->
        <div class="tw-soft-bar tw-soft-bar-2">
          <button class="tw-soft-bar-btn" id="btnOk">OK</button>
          <button class="tw-soft-bar-btn" id="btnBack">Back</button>
        </div>
      </div>

      <!-- Overlays (optional) -->
      <div class="tw-menu-backdrop" id="myMenuBackdrop"></div>
      <ul class="tw-menu" id="myMenu"></ul>
      <div class="tw-msgbox-backdrop" id="myMsgBackdrop">
        <div class="tw-msgbox" id="myMsgBox"></div>
      </div>
    </div>

    <div class="tw-toast" id="twToast"></div>
    <script src="./dist/wiz.js"></script>
  </body>
</html>
```

Then just save the code and open the HTML in your browser and it's done!

For more info on how to use the framework, check out [the docs](https://cbladeofficial.github.io/wiz.css/docs.html)!

<hr>

## Was AI used to help develop this framework?

It certainly was! It was used to extract textures from the firmware as nowadays the tools that used to be available to do so, can no longer be accessed, and AI did a very good job of extracting the textures and icons! And we used those texture files to code the framework and apps by ourselves!

<hr>

Fun fact: Our open-source framework has been worked on since December 2026.