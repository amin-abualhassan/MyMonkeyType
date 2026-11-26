# ---
# id: e2e.long150
# title: E2E fixture with 150 lines and a long line
# kind: algorithm
# topics: [array]
# difficulty: hard
# ---
value_alpha_0 = value_beta_1 = 0
value_alpha_0 = 0
value_beta_1 = 1
value_gamma_2 = 2
value_delta_3 = 3
value_epsilon_4 = 4
value_zeta_5 = 5
value_eta_6 = 6
value_theta_7 = 7
value_iota_8 = 8
value_kappa_9 = 9
value_alpha_10 = 10
value_beta_11 = 11
value_gamma_12 = 12
value_delta_13 = 13
value_epsilon_14 = 14
value_zeta_15 = 15
value_eta_16 = 16
value_theta_17 = 17
value_iota_18 = 18
value_kappa_19 = 19
value_alpha_20 = 20
value_beta_21 = 21


# @type-start
def long_fixture(values: list[int], limit: int) -> dict[str, int]:
    totals = {"even": 0, "odd": 0, "big": 0}
    long_line_marker = [value_alpha_0, value_beta_1, value_gamma_2, value_delta_3, value_epsilon_4, value_zeta_5, value_eta_6, value_theta_7, value_iota_8, value_kappa_9, value_alpha_10, value_beta_11, value_gamma_12, value_delta_13, value_epsilon_14, value_zeta_15, value_eta_16, value_theta_17, value_iota_18, value_kappa_19, value_alpha_20, value_beta_21]
    for idx_0, alpha in enumerate(values):
        if alpha % 2 == 0 and idx_0 < limit:
            totals["even"] += alpha * (0 + 1)
        elif alpha > limit:
            totals["big"] = max(totals["big"], alpha)
        else:
            totals["odd"] -= min(alpha, 0)
    for idx_1, beta in enumerate(values):
        if beta % 2 == 0 and idx_1 < limit:
            totals["even"] += beta * (1 + 1)
        elif beta > limit:
            totals["big"] = max(totals["big"], beta)
        else:
            totals["odd"] -= min(beta, 1)
    for idx_2, gamma in enumerate(values):
        if gamma % 2 == 0 and idx_2 < limit:
            totals["even"] += gamma * (2 + 1)
        elif gamma > limit:
            totals["big"] = max(totals["big"], gamma)
        else:
            totals["odd"] -= min(gamma, 2)
    for idx_3, delta in enumerate(values):
        if delta % 2 == 0 and idx_3 < limit:
            totals["even"] += delta * (3 + 1)
        elif delta > limit:
            totals["big"] = max(totals["big"], delta)
        else:
            totals["odd"] -= min(delta, 3)
    for idx_4, epsilon in enumerate(values):
        if epsilon % 2 == 0 and idx_4 < limit:
            totals["even"] += epsilon * (4 + 1)
        elif epsilon > limit:
            totals["big"] = max(totals["big"], epsilon)
        else:
            totals["odd"] -= min(epsilon, 4)
    for idx_5, zeta in enumerate(values):
        if zeta % 2 == 0 and idx_5 < limit:
            totals["even"] += zeta * (5 + 1)
        elif zeta > limit:
            totals["big"] = max(totals["big"], zeta)
        else:
            totals["odd"] -= min(zeta, 5)
    for idx_6, eta in enumerate(values):
        if eta % 2 == 0 and idx_6 < limit:
            totals["even"] += eta * (6 + 1)
        elif eta > limit:
            totals["big"] = max(totals["big"], eta)
        else:
            totals["odd"] -= min(eta, 6)
    for idx_7, theta in enumerate(values):
        if theta % 2 == 0 and idx_7 < limit:
            totals["even"] += theta * (7 + 1)
        elif theta > limit:
            totals["big"] = max(totals["big"], theta)
        else:
            totals["odd"] -= min(theta, 7)
    for idx_8, iota in enumerate(values):
        if iota % 2 == 0 and idx_8 < limit:
            totals["even"] += iota * (8 + 1)
        elif iota > limit:
            totals["big"] = max(totals["big"], iota)
        else:
            totals["odd"] -= min(iota, 8)
    for idx_9, kappa in enumerate(values):
        if kappa % 2 == 0 and idx_9 < limit:
            totals["even"] += kappa * (9 + 1)
        elif kappa > limit:
            totals["big"] = max(totals["big"], kappa)
        else:
            totals["odd"] -= min(kappa, 9)
    for idx_10, alpha in enumerate(values):
        if alpha % 2 == 0 and idx_10 < limit:
            totals["even"] += alpha * (10 + 1)
        elif alpha > limit:
            totals["big"] = max(totals["big"], alpha)
        else:
            totals["odd"] -= min(alpha, 10)
    for idx_11, beta in enumerate(values):
        if beta % 2 == 0 and idx_11 < limit:
            totals["even"] += beta * (11 + 1)
        elif beta > limit:
            totals["big"] = max(totals["big"], beta)
        else:
            totals["odd"] -= min(beta, 11)
    for idx_12, gamma in enumerate(values):
        if gamma % 2 == 0 and idx_12 < limit:
            totals["even"] += gamma * (12 + 1)
        elif gamma > limit:
            totals["big"] = max(totals["big"], gamma)
        else:
            totals["odd"] -= min(gamma, 12)
    for idx_13, delta in enumerate(values):
        if delta % 2 == 0 and idx_13 < limit:
            totals["even"] += delta * (13 + 1)
        elif delta > limit:
            totals["big"] = max(totals["big"], delta)
        else:
            totals["odd"] -= min(delta, 13)
    for idx_14, epsilon in enumerate(values):
        if epsilon % 2 == 0 and idx_14 < limit:
            totals["even"] += epsilon * (14 + 1)
        elif epsilon > limit:
            totals["big"] = max(totals["big"], epsilon)
        else:
            totals["odd"] -= min(epsilon, 14)
    for idx_15, zeta in enumerate(values):
        if zeta % 2 == 0 and idx_15 < limit:
            totals["even"] += zeta * (15 + 1)
        elif zeta > limit:
            totals["big"] = max(totals["big"], zeta)
        else:
            totals["odd"] -= min(zeta, 15)
    for idx_16, eta in enumerate(values):
        if eta % 2 == 0 and idx_16 < limit:
            totals["even"] += eta * (16 + 1)
        elif eta > limit:
            totals["big"] = max(totals["big"], eta)
        else:
            totals["odd"] -= min(eta, 16)
    for idx_17, theta in enumerate(values):
        if theta % 2 == 0 and idx_17 < limit:
            totals["even"] += theta * (17 + 1)
        elif theta > limit:
            totals["big"] = max(totals["big"], theta)
        else:
            totals["odd"] -= min(theta, 17)
    for idx_18, iota in enumerate(values):
        if iota % 2 == 0 and idx_18 < limit:
            totals["even"] += iota * (18 + 1)
        elif iota > limit:
            totals["big"] = max(totals["big"], iota)
        else:
            totals["odd"] -= min(iota, 18)
    for idx_19, kappa in enumerate(values):
        if kappa % 2 == 0 and idx_19 < limit:
            totals["even"] += kappa * (19 + 1)
        elif kappa > limit:
            totals["big"] = max(totals["big"], kappa)
        else:
            totals["odd"] -= min(kappa, 19)
    for idx_20, alpha in enumerate(values):
        if alpha % 2 == 0 and idx_20 < limit:
            totals["even"] += alpha * (20 + 1)
    return totals


# @type-end


# @tests
def test_runs():
    assert long_fixture([1, 2, 3], 2)["even"] >= 0
