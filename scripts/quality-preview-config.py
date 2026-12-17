"""Fail-closed configuration contract; no network, credentials or DB queries."""
import argparse
import copy
import sys
import tomllib
import unittest
from pathlib import Path
from uuid import UUID

APPROVED_PREVIEW_DB = "67ae5de6-331b-45c6-ade8-58f9f2eb6876"
ROOT = Path(__file__).resolve().parent.parent


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate(config):
    previews = config.get("previews")
    require(isinstance(previews, dict), "missing previews configuration")
    require(config.get("preview_urls") is False, "public Preview URLs must be disabled")
    require(config.get("workers_dev", True) is True, "production workers.dev URL must stay enabled")
    require(not config.get("routes") and not config.get("route"), "unexpected custom routes; review Preview exposure")
    require(set(previews) == {"d1_databases", "durable_objects"}, "unexpected/missing Preview bindings")
    prod = config.get("d1_databases")
    d1 = previews["d1_databases"]
    require(isinstance(prod, list) and len(prod) == 1 and prod[0].get("binding") == "DB", "unexpected production DB config")
    require(isinstance(d1, list) and len(d1) == 1 and isinstance(d1[0], dict), "exactly one Preview D1 binding required")
    require(set(d1[0]) == {"binding", "database_name", "database_id"}, "unexpected Preview D1 properties")
    require(d1[0]["binding"] == "DB" and d1[0]["database_name"] == "playroom-preview-db", "wrong Preview D1 binding/name")
    try:
        prod_id = UUID(prod[0]["database_id"])
        preview_id = UUID(d1[0]["database_id"])
    except (KeyError, ValueError, AttributeError, TypeError) as exc:
        raise ValueError("malformed DB UUID") from exc
    require(prod_id != preview_id, "Preview must never use production DB")
    require(str(preview_id) == APPROVED_PREVIEW_DB, "unapproved Preview database ID")
    require(prod[0]["database_name"] != d1[0]["database_name"], "Preview database name aliases production")
    expected_do = {"bindings": [{"name": "ROOMS", "class_name": "RoomDurableObject"}]}
    require(previews["durable_objects"] == expected_do, "Preview ROOMS must use its own namespace, not a foreign script")
    require(config.get("durable_objects") == expected_do, "production Durable Object class/binding changed")
    require(any("RoomDurableObject" in m.get("new_sqlite_classes", []) for m in config.get("migrations", [])), "missing Durable Object migration")


def load(path):
    with Path(path).open("rb") as f:
        return tomllib.load(f)


def check_parent(candidate, parent):
    # Verify this candidate only changes the public Preview hostname and isolated bindings.
    stripped = {k: v for k, v in candidate.items() if k not in {"previews", "preview_urls"}}
    require(stripped == {k: v for k, v in parent.items() if k not in {"previews", "preview_urls"}}, "production configuration drift from parent")


class DetectorTests(unittest.TestCase):
    def setUp(self):
        self.cfg = load(ROOT / "wrangler.toml")

    def reject(self, mutate):
        modified = copy.deepcopy(self.cfg)
        mutate(modified)
        with self.assertRaises(ValueError):
            validate(modified)

    def test_valid_candidate(self):
        validate(self.cfg)

    def test_missing_previews(self):
        self.reject(lambda c: c.pop("previews"))

    def test_public_preview(self):
        self.reject(lambda c: c.update(preview_urls=True))

    def test_missing_public_preview_setting(self):
        self.reject(lambda c: c.pop("preview_urls"))

    def test_production_url_disabled(self):
        self.reject(lambda c: c.update(workers_dev=False))

    def test_custom_route(self):
        self.reject(lambda c: c.update(routes=[{"pattern": "preview.example.test", "previews_enabled": True}]))

    def test_missing_preview_db(self):
        self.reject(lambda c: c["previews"].pop("d1_databases"))

    def test_shared_database(self):
        self.reject(lambda c: c["previews"]["d1_databases"][0].update(database_id=c["d1_databases"][0]["database_id"].upper()))

    def test_unapproved_db(self):
        self.reject(lambda c: c["previews"]["d1_databases"][0].update(database_id="11111111-1111-4111-8111-111111111111"))

    def test_invalid_db_uuid(self):
        self.reject(lambda c: c["previews"]["d1_databases"][0].update(database_id="invalid"))

    def test_db_alias(self):
        self.reject(lambda c: c["d1_databases"][0].update(database_name=c["previews"]["d1_databases"][0]["database_name"]))

    def test_extra_binding(self):
        self.reject(lambda c: c["previews"]["d1_databases"].append(copy.deepcopy(c["d1_databases"][0])))

    def test_missing_do(self):
        self.reject(lambda c: c["previews"].pop("durable_objects"))

    def test_foreign_do_script(self):
        self.reject(lambda c: c["previews"]["durable_objects"]["bindings"][0].update(script_name="playroom"))

    def test_wrong_do_class(self):
        self.reject(lambda c: c["previews"]["durable_objects"]["bindings"][0].update(class_name="Other"))

    def test_missing_migration(self):
        self.reject(lambda c: c.pop("migrations"))

    def test_extra_preview_secret_binding(self):
        self.reject(lambda c: c["previews"].update(vars={"UNEXPECTED": "value"}))

    def test_parent_production_drift(self):
        modified = copy.deepcopy(self.cfg)
        modified["assets"]["directory"] = "other"
        with self.assertRaisesRegex(ValueError, "production configuration drift"):
            check_parent(modified, self.cfg)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", default=ROOT / "wrangler.toml")
    parser.add_argument("--parent", help="Compare production fields to exact parent")
    parser.add_argument("--test", action="store_true", help="Run positive and adversarial detector fixtures")
    options = parser.parse_args()
    try:
        candidate = load(options.config)
        validate(candidate)
        if options.parent:
            check_parent(candidate, load(options.parent))
    except (ValueError, OSError, TypeError) as exc:
        print(f"Preview configuration rejected: {exc}", file=sys.stderr)
        return 1
    print("Preview configuration validated (static; no remote access)")
    if options.test:
        suite = unittest.defaultTestLoader.loadTestsFromTestCase(DetectorTests)
        return 0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
