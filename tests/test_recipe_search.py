import cli


def test_search_reviewed_settings_and_titles(monkeypatch):
    results = []
    monkeypatch.setattr(cli, "emit", results.append)
    for term in ("Granite Rollers", "rotor_pins"):
        cli.review(search=term, folder="A326", brief=True)
        assert results.pop() == [{"reference": "A326-1", "template": "field_rotor"}]
    cli.review(search="Final Wink", brief=True)
    assert {"reference": "B350-1", "template": "blink"} in results.pop()
