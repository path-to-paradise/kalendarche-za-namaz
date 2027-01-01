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
    var enableBtn = document.getElementById('qibla-enable');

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

    // Heading (degrees clockwise from north) the TOP of the phone points to.
    // Held flat (normal compass use) this is simply 360 - alpha; held upright the
    // phone is aimed with its back, so use the tilt-compensated formula instead.
    function headingFromAngles(alpha, beta, gamma) {
        var a = rad(alpha), b = rad(beta), g = rad(gamma);
        var flatness = Math.cos(b) * Math.cos(g);
        if (flatness > 0.7) return (360 - alpha + 360) % 360;
        var cA = Math.cos(a), sA = Math.sin(a), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
        var rA = -cA * sG - sA * sB * cG;
        var rB = -sA * sG + cA * sB * cG;
        var h = Math.atan(rA / rB);
        if (rB < 0) h += Math.PI; else if (rA < 0) h += 2 * Math.PI;
        return h * 180 / Math.PI;
    }

    var gotHeading = false;
    function onOrientation(e) {
        var heading = null;
        if (typeof e.webkitCompassHeading === 'number') {
            heading = e.webkitCompassHeading; // iOS
        } else if (typeof e.alpha === 'number') {
            if (typeof e.beta === 'number' && typeof e.gamma === 'number') {
                heading = headingFromAngles(e.alpha, e.beta, e.gamma);
            } else {
                heading = (360 - e.alpha) % 360;
            }
        }
        if (heading !== null && qibla !== null) {
            gotHeading = true;
            enableBtn.hidden = true;
            setHeading(heading);
        }
    }

    function listen() {
        if (listening) return;
        listening = true;
        // Prefer the absolute (north-referenced) event; fall back to the plain one.
        if ('ondeviceorientationabsolute' in window) {
            window.addEventListener('deviceorientationabsolute', onOrientation, true);
        } else {
            window.addEventListener('deviceorientation', onOrientation, true);
        }
    }

    // iOS only lets the page read the compass after permission asked from inside a tap.
    function requestSensors() {
        var DOE = window.DeviceOrientationEvent;
        if (DOE && typeof DOE.requestPermission === 'function') {
            return DOE.requestPermission().then(function (r) {
                if (r === 'granted') { listen(); return true; }
                return false;
            }).catch(function () { return false; });
        }
        listen();
        return Promise.resolve(true);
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
        // Android/desktop start listening right away; iOS waits for the button below.
        var DOE = window.DeviceOrientationEvent;
        if (!(DOE && typeof DOE.requestPermission === 'function')) listen();
        setTimeout(function () {
            if (!gotHeading) {
                var needsTap = DOE && typeof DOE.requestPermission === 'function';
                enableBtn.hidden = !needsTap;
                statusEl.textContent = t().qiblaNoCompass + ' ' + deg + '\u00B0';
            }
        }, 2500);
    }

    enableBtn.addEventListener('click', function () {
        requestSensors().then(function (ok) {
            if (!ok) statusEl.textContent = t().qiblaCompassDenied;
        });
    });

    allowBtn.addEventListener('click', function () {
        errorEl.hidden = true;
        if (!navigator.geolocation) {
            showError(t().qiblaUnavailable);
            return;
        }
        requestSensors(); // must be called straight from the tap (iOS)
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
        document.dispatchEvent(new CustomEvent('app-track', { detail: { type: 'qibla_open', detail: '' } }));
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
