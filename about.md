---
layout: default
title: About
permalink: /about/
---

{% assign career = site.data.portfolio.career %}

<section class="page-title">
  <p class="eyebrow">About</p>
  <h1>문제를 이해하고 제품으로 해결하는 Product Engineer입니다.</h1>
  <p class="page-description">
    백엔드 실무 경험을 기반으로 제품의 요구사항 분석, 설계, 풀스택 구현, 검증과 운영을 연결하는 개발자 김성식입니다.
  </p>
  <div class="link-row">
    <a href="{{ site.author.resume_url }}">이력서</a>
    <a href="{{ site.author.portfolio_url }}">별도 포트폴리오</a>
    <a href="https://github.com/{{ site.author.github }}">GitHub</a>
    <a href="mailto:{{ site.author.email }}">이메일</a>
  </div>
</section>

<section class="content">
  <h2>소개</h2>
  <p>
    사용자가 왜 불편을 느끼는지 파악하고, 그 문제를 해결하는 제품을 만드는 일에 집중합니다.
    기능의 구현뿐 아니라 사용자 흐름, 데이터 정합성, 유지보수성과 운영 가능성을 함께 고려합니다.
  </p>
  <p>
    실무에서는 고객 요청을 분석해 기능을 개선하고, 대용량 조회와 파일 다운로드처럼 데이터가 늘어날수록
    드러나는 문제를 해결했습니다. 코드를 고친 뒤에는 테스트와 운영 반영, 반영 후 확인까지 직접 챙겼습니다.
  </p>

  <h2>실무 경험</h2>
  <div class="career-item">
    <div class="career-head">
      <strong>{{ career.company }} · {{ career.team }}</strong>
      <span>{{ career.period }} ({{ career.duration }})</span>
    </div>
    <p>{{ career.role }}</p>
    <ul>
      {% for duty in career.duties %}
        <li>{{ duty }}</li>
      {% endfor %}
    </ul>
    <p class="card-stack">{{ career.stack }}</p>
  </div>
  <p>
    구체적인 문제 해결 사례는 <a href="{{ '/projects/' | relative_url }}">Projects</a>에 문제 · 접근 · 결과 순서로 정리했습니다.
  </p>

  <h2>기술 스택</h2>
  <dl class="skill-list">
    {% for group in site.data.portfolio.skills %}
      <div>
        <dt>{{ group.level }}</dt>
        <dd>
          {% for item in group.items %}<span>{{ item }}</span>{% endfor %}
        </dd>
      </div>
    {% endfor %}
  </dl>

  <h2 id="how-i-work">일하는 방식</h2>
  <dl class="work-method">
    {% for step in site.data.portfolio.working_method %}
      <dt><strong>{{ step.title }}</strong></dt>
      <dd>{{ step.summary }}</dd>
    {% endfor %}
  </dl>

  <h2>AI를 활용하는 방식</h2>
  <p>AI는 문제 탐색, 요구사항 구조화, 설계 대안 비교, 코드 작성 및 테스트 보조에 활용합니다. AI가 제안한 내용은 근거와 실제 동작을 확인하고, 기술적 선택과 최종 결과에 대한 책임은 개발자가 갖는다는 원칙을 지킵니다.</p>

  <h2>지속적으로 발전시키는 업무 체계</h2>
  <p>프로젝트를 끝내는 것에서 그치지 않고, 성공 기준·의사결정·회고를 재사용 가능한 업무 방법론으로 발전시키고 있습니다. 이 과정의 기록은 <a href="{{ '/projects/' | relative_url }}#side-projects">Personal Workspace 프로젝트</a>로 연결합니다.</p>

  <h2>이 블로그에 대해</h2>
  <p>
    "어떤 개념인가"보다 "어디서 문제를 만나고, 어떤 기준으로 선택하며, 운영에서 무엇을 먼저 확인해야 하는가"를
    함께 남기려고 합니다. Java, Spring Boot, JPA, HTTP API, 데이터베이스, 캐시, 비동기 처리, 배포 자동화,
    관측성과 성능 이슈를 중심으로 글을 쌓고 있습니다.
  </p>
  <p>
    처음 방문했다면 <a href="{{ '/start-here/' | relative_url }}">Start Here</a>에서 주제별 읽는 순서를,
    <a href="{{ '/posts/' | relative_url }}">Posts</a>에서 태그와 검색으로 전체 글을 볼 수 있습니다.
  </p>
</section>
