import {Confetti} from "@uva-fnwi/datanose-ui";

import still from "./graduation-still.svg";
import graduationArtwork from "./graduation.svg";
import styles from "./PageAnimations.module.css";
import type {PageAnimation} from "~/store/api/types/instances";

export function PageAnimations({animations}: {animations: PageAnimation[]}) {
    if (!animations.length) return null;
    const graduation = animations.includes("Graduation");
    return (
        <div className={styles.effects} aria-hidden="true">
            {graduation && <div className={styles.skyline} />}
            {animations.includes("Confetti") && (
                <div data-animation="Confetti">
                    <div className={styles.paper} />
                    <Confetti isActive count={142} className={styles.falling} />
                </div>
            )}
            {graduation && (
                <picture data-animation="Graduation">
                    <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
                    <img className={styles.graduation} src={graduationArtwork} alt="" />
                </picture>
            )}
        </div>
    );
}
