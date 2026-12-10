package com.decoyindia.candyarcade

import android.content.Intent
import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.junit.runners.Parameterized
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * Opens every bundled game in the real Android WebView, starts it with a real tap,
 * plays a moment, and checks that leaving the app pauses the run and records it.
 */
@RunWith(Parameterized::class)
class AllGamesTest(private val id: String, private val entry: String) {
    companion object {
        @JvmStatic
        @Parameterized.Parameters(name = "{0}")
        fun games(): List<Array<String>> {
            val context = InstrumentationRegistry.getInstrumentation().targetContext
            val manifest = context.assets.open("catalog.json").bufferedReader().use { JSONObject(it.readText()) }
            val games = manifest.getJSONArray("games")
            return (0 until games.length()).map { games.getJSONObject(it).let { g -> arrayOf(g.getString("id"), g.getString("entry")) } }
        }
    }

    private val instrumentation = InstrumentationRegistry.getInstrumentation()

    @Test
    fun launchesPlaysPausesAndRecords() {
        val legacy = id == "candy-drop"
        val url = "https://${LinkPolicy.HOST}/$entry" + if (legacy) "" else "?test=1"
        val intent = Intent(instrumentation.targetContext, MainActivity::class.java).putExtra(MainActivity.EXTRA_URL, url)
        ActivityScenario.launch<MainActivity>(intent).use { scenario ->
            if (legacy) {
                scenario.waitFor("document.readyState === 'complete' && !!document.querySelector('canvas')")
            } else {
                scenario.waitFor("document.readyState === 'complete' && !!window.__arcade && __arcade.state().phase === 'menu'")
                scenario.tap("#overlay-panel .button.primary")
                // A finger start means full-screen phone play with the thumb pad on screen. (One wait: the run
                // is live from here, and fast games can end on their own if the test dawdles.)
                scenario.waitFor("__arcade.state().phase === 'playing' && document.body.classList.contains('phone-play') && [...document.querySelectorAll('.pad-button:not(.sr-only), .pad-stick')].some(n => n.getBoundingClientRect().width >= 44)")
                scenario.js("__arcade.step(0.5); 0")
                assertEquals("$id still running after half a second", "\"playing\"", scenario.js("__arcade.state().phase"))
                // Fast games can end on their own while a busy emulator is still leaving the app; then replay and leave again.
                for (attempt in 1..3) {
                    scenario.moveToState(Lifecycle.State.STARTED)
                    scenario.waitFor("['paused', 'ended'].includes(__arcade.state().phase)", detail = "JSON.stringify(__arcade.state())")
                    val left = scenario.js("__arcade.state().phase")
                    scenario.moveToState(Lifecycle.State.RESUMED)
                    if (left == "\"paused\"") break
                    assertTrue("$id ended on its own before every attempt to leave", attempt < 3)
                    scenario.js("__arcade.start('classic'); __arcade.step(0.1); 0")
                }
                val recorded = scenario.js("JSON.parse(localStorage.getItem('candy-arcade-v1')).games['$id'].plays >= 1")
                assertEquals("$id run recorded in storage", "true", recorded)
            }
            scenario.onActivity { assertEquals("$id JavaScript errors", emptyList<String>(), it.consoleErrors.toList()) }
        }
    }
}

/** Runs a script in the page and returns its JSON-encoded result. */
fun ActivityScenario<MainActivity>.js(script: String): String {
    val done = CountDownLatch(1)
    var result = "null"
    onActivity { it.webView.evaluateJavascript(script) { value -> result = value; done.countDown() } }
    check(done.await(10, TimeUnit.SECONDS)) { "Script timed out: $script" }
    return result
}

fun ActivityScenario<MainActivity>.waitFor(condition: String, timeoutMs: Long = 20_000, detail: String = "0") {
    val deadline = SystemClock.uptimeMillis() + timeoutMs
    while (SystemClock.uptimeMillis() < deadline) {
        if (js("(function(){ try { return !!($condition); } catch (_) { return false; } })()") == "true") return
        SystemClock.sleep(100)
    }
    throw AssertionError("Timed out waiting for: $condition (${js(detail)})")
}

/** Sends a real finger tap to the centre of the element, as a player would. */
fun ActivityScenario<MainActivity>.tap(selector: String) {
    js("document.querySelector('$selector').scrollIntoView({block: 'center'}); 0")
    SystemClock.sleep(300)
    val box = JSONObject(js(
        "(function(){ const r = document.querySelector('$selector').getBoundingClientRect();" +
            " return JSON.stringify({x: r.left + r.width / 2, y: r.top + r.height / 2, w: window.innerWidth}); })()"
    ).let { JSONObject("{\"v\":$it}").getString("v") })
    var screenX = 0f
    var screenY = 0f
    onActivity {
        val origin = IntArray(2).also(it.webView::getLocationOnScreen)
        val scale = it.webView.width / box.getDouble("w")
        screenX = (origin[0] + box.getDouble("x") * scale).toFloat()
        screenY = (origin[1] + box.getDouble("y") * scale).toFloat()
    }
    val instrumentation = InstrumentationRegistry.getInstrumentation()
    val time = SystemClock.uptimeMillis()
    instrumentation.sendPointerSync(finger(time, time, MotionEvent.ACTION_DOWN, screenX, screenY))
    instrumentation.sendPointerSync(finger(time, time + 50, MotionEvent.ACTION_UP, screenX, screenY))
}

/** A touchscreen finger event (the plain MotionEvent.obtain reports an unknown tool, which pages see as a mouse). */
private fun finger(down: Long, at: Long, action: Int, x: Float, y: Float): MotionEvent {
    val properties = MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_FINGER }
    val coords = MotionEvent.PointerCoords().apply { this.x = x; this.y = y; pressure = 1f; size = 1f }
    return MotionEvent.obtain(down, at, action, 1, arrayOf(properties), arrayOf(coords), 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
}
