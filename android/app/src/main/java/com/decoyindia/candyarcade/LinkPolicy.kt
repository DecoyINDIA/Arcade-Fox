package com.decoyindia.candyarcade

/** Decides where a navigation goes: the bundled arcade, another app, or nowhere. */
object LinkPolicy {
    /** WebViewAssetLoader's reserved domain: one stable HTTPS origin, so scores in localStorage persist. */
    const val HOST = "appassets.androidplatform.net"
    const val START_URL = "https://$HOST/arcade.html"

    enum class Target { BUNDLED, EXTERNAL, BLOCKED }

    fun classify(scheme: String?, host: String?): Target {
        val s = scheme?.lowercase()
        return when {
            s == "https" && host.equals(HOST, ignoreCase = true) -> Target.BUNDLED
            s == "https" || s == "http" || s == "mailto" -> Target.EXTERNAL
            else -> Target.BLOCKED
        }
    }
}
