package com.decoyindia.candyarcade

import com.decoyindia.candyarcade.LinkPolicy.Target.BLOCKED
import com.decoyindia.candyarcade.LinkPolicy.Target.BUNDLED
import com.decoyindia.candyarcade.LinkPolicy.Target.EXTERNAL
import org.junit.Assert.assertEquals
import org.junit.Test

class LinkPolicyTest {
    @Test fun bundledPagesStayInTheApp() {
        assertEquals(BUNDLED, LinkPolicy.classify("https", LinkPolicy.HOST))
        assertEquals(BUNDLED, LinkPolicy.classify("HTTPS", "AppAssets.AndroidPlatform.net"))
    }

    @Test fun theStartPageIsBundled() {
        val uri = java.net.URI(LinkPolicy.START_URL)
        assertEquals(BUNDLED, LinkPolicy.classify(uri.scheme, uri.host))
    }

    @Test fun webLinksOpenElsewhere() {
        assertEquals(EXTERNAL, LinkPolicy.classify("https", "decoyindia.github.io"))
        assertEquals(EXTERNAL, LinkPolicy.classify("http", LinkPolicy.HOST))
        assertEquals(EXTERNAL, LinkPolicy.classify("mailto", null))
    }

    @Test fun localAndScriptSchemesAreRefused() {
        for (scheme in listOf("file", "content", "javascript", "intent", "data", null)) {
            assertEquals(scheme.toString(), BLOCKED, LinkPolicy.classify(scheme, LinkPolicy.HOST))
        }
    }
}
