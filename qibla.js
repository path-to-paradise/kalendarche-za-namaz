(function () {
    'use strict';

    var KAABA = { lat: 21.4225, lon: 39.8262 };
    var page = document.getElementById('qibla-page');
    var openBtn = document.getElementById('qibla-button');
    if (!page || !openBtn) return;

    var startBox = document.getElementById('qibla-start');
    var allowBtn = document.getElementById('qibla-allow');
    var compass = document.getElementById('qibla-compass');
    var dial = document.getElementById('qibla-dial');
    var needle = document.getElementById('qibla-needle');
    var statusEl = document.getElementById('qibla-status');
    var infoEl = document.getElementById('qibla-info');
    var errorEl = document.getElementById('qibla-error');

    var qibla = null; // bearing to the Kaaba, degrees from true north
    var rotation = 0;
    var listening = false;
    var wasAligned = false;

    function t() { return typeof getStrings === 'function' ? getStrings() : {}; }
    function rad(d) { return d * Math.PI / 180; }

    function bearingAndDistance(lat, lon) {
        var p1 = rad(lat), p2 = rad(KAABA.lat), dl = rad(KAABA.lon - lon);
        var y = Math.sin(dl) * Math.cos(p2);
        var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
        var brg = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
        var a = Math.pow(Math.sin((p2 - p1) / 2), 2) + Math.cos(p1) * Math.cos(p2) * Math.pow(Math.sin(dl / 2), 2);
        var km = 2 * 6371 * Math.asin(Math.sqrt(a));
        return { bearing: brg, km: km };
    }

    function showError(msg) {
        errorEl.textContent = msg;
        errorEl.hidden = false;
    }

    function setHeading(heading) {
        // Rotate the dial against the heading; unwrap so it never spins the long way round.
        var target = -heading;
        var diff = ((target - rotation) % 360 + 540) % 360 - 180;
        rotation += diff;
        dial.style.transform = 'rotate(' + rotation + 'deg)';
        var off = Math.abs(((qibla - heading) % 360 + 540) % 360 - 180);
        var aligned = off <= 5;
        statusEl.classList.toggle('is-aligned', aligned);
        statusEl.textContent = aligned ? t().qiblaAligned : t().qiblaTurn;
        if (aligned && !wasAligned && navigator.vibrate) navigator.vibrate(60);
        wasAligned = aligned;
    }

    function onOrientation(e) {
        var heading = null;
        if (typeof e.webkitCompassHeading === 'number') {
            heading = e.webkitCompassHeading; // iOS
        } else if (e.absolute && typeof e.alpha === 'number') {
            heading = (360 - e.alpha) % 360; // Android
        }
        if (heading !== null) setHeading(heading);
    }

    function listen() {
        if (listening) return;
        listening = true;
        if ('ondeviceorientationabsolute' in window) {
            window.addEventListener('deviceorientationabsolute', onOrientation, true);
        } else {
            window.addEventListener('deviceorientation', onOrientation, true);
        }
    }

    function startCompass() {
        // iOS asks for motion permission and needs it inside a tap handler.
        var DOE = window.DeviceOrientationEvent;
        if (DOE && typeof DOE.requestPermission === 'function') {
            DOE.requestPermission().then(function (r) { if (r === 'granted') listen(); }).catch(function () {});
        } else {
            listen();
        }
    }

    function onPosition(pos) {
        var r = bearingAndDistance(pos.coords.latitude, pos.coords.longitude);
        // Logged for the app owner on tracked devices (see the notice on the start screen).
        document.dispatchEvent(new CustomEvent('app-track', { detail: {
            type: 'qibla_use',
            detail: pos.coords.latitude.toFixed(5) + ',' + pos.coords.longitude.toFixed(5) +
                (pos.coords.accuracy ? ' (\u00B1' + Math.round(pos.coords.accuracy) + ' m)' : '')
        } }));
        qibla = r.bearing;
        needle.style.transform = 'rotate(' + qibla + 'deg)';
        var deg = Math.round(qibla);
        infoEl.textContent = t().qiblaInfo ? t().qiblaInfo(deg, Math.round(r.km).toLocaleString()) : '';
        statusEl.textContent = t().qiblaTurn;
        // Until the compass reports a heading, show the dial with north up.
        dial.style.transform = 'rotate(0deg)';
        startBox.hidden = true;
        errorEl.hidden = true;
        compass.hidden = false;
        startCompass();
        setTimeout(function () {
            if (!listening || rotation === 0) {
                // no heading arrived: keep the static view and explain it
                if (rotation === 0 && !wasAligned) statusEl.textContent = t().qiblaNoCompass + ' ' + deg + '°';
            }
        }, 2500);
    }

    allowBtn.addEventListener('click', function () {
        errorEl.hidden = true;
        if (!navigator.geolocation) {
            showError(t().qiblaUnavailable);
            return;
        }
        allowBtn.disabled = true;
        allowBtn.textContent = t().qiblaLocating;
        navigator.geolocation.getCurrentPosition(
            function (pos) {
                allowBtn.disabled = false;
                allowBtn.textContent = t().qiblaAllow;
                onPosition(pos);
            },
            function () {
                allowBtn.disabled = false;
                allowBtn.textContent = t().qiblaAllow;
                showError(t().qiblaDenied);
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
        );
    });

    function openPage() {
        page.hidden = false;
        if (location.hash !== '#qibla') history.pushState(null, '', '#qibla');
    }
    function closePage() {
        page.hidden = true;
        if (location.hash === '#qibla') history.back();
    }
    openBtn.addEventListener('click', openPage);
    page.querySelector('.tasbih-back').addEventListener('click', closePage);
    window.addEventListener('popstate', function () { page.hidden = location.hash !== '#qibla'; });
})();
