// talks.dmarz.xyz: sends every request to the talks page on the main site.
export default {
  fetch() {
    return Response.redirect("https://www.dmarz.xyz/talks", 302)
  },
}
