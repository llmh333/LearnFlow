package com.learnflow.backend.curriculum.api.v1;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Curriculum.BASE)
public class CurriculumController {

    private final CurriculumService curriculumService;
    private final AccountService accountService;

    public CurriculumController(
            CurriculumService curriculumService, AccountService accountService) {
        this.curriculumService = curriculumService;
        this.accountService = accountService;
    }

    /** Courses of the language the learner studies (D70). */
    @GetMapping(ApiPaths.V1.Curriculum.COURSES)
    public List<CourseResponse> listCourses(@AuthenticationPrincipal Long userId) {
        return curriculumService.listCourses(accountService.studyLanguage(userId));
    }
}
