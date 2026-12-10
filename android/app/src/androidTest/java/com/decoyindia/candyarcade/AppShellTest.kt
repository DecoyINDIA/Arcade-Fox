package com.decoyindia.candyarcade

import android.content.Intent
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class AppShellTest {
    private val context = InstrumentationRegistry.getInstrumentation().targetContext

    @Test
    fun opensTheHubOfflineWithEveryGameListed() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            scenario.waitFor("document.readyState === 'complete' && document.querySelectorAll('.game-card').length > 0")
            assertEquals("\"${LinkPolicy.START_URL}\"", scenario.js("location.href"))
            assertEquals("100", scenario.js("ArcadeCore.CATALOG.length"))
            // Network requests never leave the device: the host answers them with a refusal.
            scenario.js("fetch('https://example.com/').then(r => window.__probe = r.status).catch(() => window.__probe = 'refused'); 0")
            scenario.waitFor("window.__probe !== undefined")
            val probe = scenario.js("String(window.__probe)")
            assertTrue("Network request escaped: $probe", probe == "\"refused\"" || probe == "\"403\"")
            scenario.onActivity { assertEquals(emptyList<String>(), it.consoleErrors.filterNot { e -> "example.com" in e }) }
        }
    }

    @Test
    fun backPausesPhonePlayAndStaysInTheGame() {
        val url = "https://${LinkPolicy.HOST}/games/sunset-sprint/index.html?test=1"
        val intent = Intent(context, MainActivity::class.java).putExtra(MainActivity.EXTRA_URL, url)
        ActivityScenario.launch<MainActivity>(intent).use { scenario ->
            scenario.waitFor("!!window.__arcade && __arcade.state().phase === 'menu'")
            scenario.tap("#overlay-panel .button.primary")
            scenario.waitFor("__arcade.state().phase === 'playing' && document.body.classList.contains('phone-play')")
            scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
            scenario.waitFor("__arcade.state().phase === 'paused' && !document.body.classList.contains('phone-play')")
            assertTrue(scenario.js("location.href").contains("sunset-sprint"))
            assertEquals("true", scenario.js("!!navigator.vibrate"))
        }
    }

    @Test
    fun scoresSurviveClosingTheApp() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            scenario.waitFor("!!window.ArcadeCore")
            scenario.js("localStorage.clear(); ArcadeCore.browserStorage().begin('skybound'); 0")
        }
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            scenario.waitFor("!!window.ArcadeCore")
            assertEquals("1", scenario.js("ArcadeCore.browserStorage().read().games['skybound'].plays"))
        }
    }

    @Test
    fun intentsCannotOpenPagesOutsideTheBundle() {
        val intent = Intent(context, MainActivity::class.java).putExtra(MainActivity.EXTRA_URL, "https://example.com/")
        ActivityScenario.launch<MainActivity>(intent).use { scenario ->
            scenario.waitFor("document.readyState === 'complete'")
            assertEquals("\"${LinkPolicy.START_URL}\"", scenario.js("location.href"))
        }
    }

    @Test
    fun recoversWhenTheWebRendererDies() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            scenario.waitFor("document.readyState === 'complete'")
            var before = 0
            scenario.onActivity { before = System.identityHashCode(it.webView); it.webView.loadUrl("chrome://crash") }
            val deadline = android.os.SystemClock.uptimeMillis() + 20_000
            var after = before
            while (after == before && android.os.SystemClock.uptimeMillis() < deadline) {
                android.os.SystemClock.sleep(200)
                scenario.onActivity { after = System.identityHashCode(it.webView) }
            }
            assertTrue("Activity did not rebuild its WebView", after != before)
            scenario.waitFor("document.readyState === 'complete' && !!window.ArcadeCore")
        }
    }
}
